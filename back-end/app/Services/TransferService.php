<?php

namespace App\Services;

use App\Models\Account;
use App\Models\SavingsGoal;
use App\Models\Transaction;
use App\Models\Transfer;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TransferService
{
    public const DEFAULT_TIMEZONE = 'Asia/Manila';

    public function __construct(
        private readonly AccountBalanceService $balances,
        private readonly SavingsGoalService $goals,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginateFor(User $user, array $filters): LengthAwarePaginator
    {
        $perPage = min(max((int) ($filters['per_page'] ?? 15), 1), 50);

        return Transfer::query()
            ->with(['fromAccount', 'toAccount', 'savingsGoal'])
            ->where('user_id', $user->id)
            ->when($filters['from_account_id'] ?? null, fn ($query, $accountId) => $query->where('from_account_id', $accountId))
            ->when($filters['to_account_id'] ?? null, fn ($query, $accountId) => $query->where('to_account_id', $accountId))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['start_date'] ?? null, fn ($query, $date) => $query->whereDate('transfer_date', '>=', $date))
            ->when($filters['end_date'] ?? null, fn ($query, $date) => $query->whereDate('transfer_date', '<=', $date))
            ->when($filters['search'] ?? null, function ($query, $search): void {
                $query->where(function ($inner) use ($search): void {
                    $inner->where('description', 'like', '%'.$search.'%')
                        ->orWhere('reference_number', 'like', '%'.$search.'%');
                });
            })
            ->orderByDesc('transfer_date')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @return array<string, int|string>
     */
    public function summaryFor(User $user): array
    {
        $recentFrom = Carbon::now(self::DEFAULT_TIMEZONE)->subDays(29)->startOfDay();

        $totals = Transfer::query()
            ->where('user_id', $user->id)
            ->toBase()
            ->selectRaw('COUNT(*) as total_transfers')
            ->selectRaw("COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) as completed_amount")
            ->selectRaw("SUM(CASE WHEN transfer_date >= ? THEN 1 ELSE 0 END) as recent_transfers", [$recentFrom->toDateTimeString()])
            ->selectRaw("SUM(CASE WHEN status = 'reversed' THEN 1 ELSE 0 END) as reversed_transfers")
            ->first();

        return [
            'total_transfers' => (int) ($totals->total_transfers ?? 0),
            'total_amount_transferred' => $this->balances->money($totals->completed_amount ?? 0),
            'recent_transfers' => (int) ($totals->recent_transfers ?? 0),
            'reversed_transfers' => (int) ($totals->reversed_transfers ?? 0),
        ];
    }

    public function show(Transfer $transfer): Transfer
    {
        return $transfer->load([
            'fromAccount',
            'toAccount',
            'savingsGoal',
            'savingsContribution',
            'transactions' => fn ($query) => $query->with('account')->orderBy('id'),
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(User $user, array $data): Transfer
    {
        $idempotencyKey = $this->normalizeIdempotencyKey($data['idempotency_key'] ?? null);

        if ($idempotencyKey !== null) {
            $existing = $this->findByIdempotencyKey($user, $idempotencyKey);

            if ($existing) {
                return $this->show($existing);
            }
        }

        try {
            return DB::transaction(function () use ($user, $data, $idempotencyKey): Transfer {
                if ($idempotencyKey !== null) {
                    $existing = Transfer::query()
                        ->where('user_id', $user->id)
                        ->where('idempotency_key', $idempotencyKey)
                        ->lockForUpdate()
                        ->first();

                    if ($existing) {
                        return $this->show($existing);
                    }
                }

                $fromAccountId = (int) $data['from_account_id'];
                $toAccountId = (int) $data['to_account_id'];

                if ($fromAccountId === $toAccountId) {
                    throw ValidationException::withMessages([
                        'to_account_id' => ['Source and destination accounts must be different.'],
                    ]);
                }

                [$fromAccount, $toAccount] = $this->lockAccounts($user, $fromAccountId, $toAccountId);
                $this->assertAccountsCanTransfer($fromAccount, $toAccount);

                $amount = $this->balances->money($data['amount']);
                $available = $this->balances->currentBalance($fromAccount);

                if (bccomp($available, $amount, 2) < 0) {
                    throw ValidationException::withMessages([
                        'amount' => ['The source account does not have enough available balance.'],
                    ]);
                }

                $goal = $this->resolveOptionalGoal($user, $data['savings_goal_id'] ?? null);
                $transferDate = $this->parseTransferDate((string) $data['transfer_date']);

                $transfer = new Transfer([
                    'amount' => $amount,
                    'description' => $data['description'] ?? null,
                    'transfer_date' => $transferDate,
                ]);
                $transfer->user_id = $user->id;
                $transfer->from_account_id = $fromAccount->id;
                $transfer->to_account_id = $toAccount->id;
                $transfer->savings_goal_id = $goal?->id;
                $transfer->status = 'completed';
                $transfer->reference_number = $this->makeReferenceNumber();
                $transfer->idempotency_key = $idempotencyKey;
                $transfer->save();

                $this->createLedgerEntry($user, $transfer, $fromAccount, 'transfer_out', false);
                $this->createLedgerEntry($user, $transfer, $toAccount, 'transfer_in', false);

                if ($goal) {
                    $this->goals->addTransferContribution($goal, [
                        'amount' => $amount,
                        'contribution_date' => $transferDate->toDateString(),
                        'note' => $transfer->description ?: 'Transfer '.$transfer->reference_number,
                        'transfer_id' => $transfer->id,
                    ]);
                }

                return $this->show($transfer->refresh());
            });
        } catch (QueryException $exception) {
            if ($idempotencyKey !== null && $this->isUniqueConstraint($exception)) {
                $existing = $this->findByIdempotencyKey($user, $idempotencyKey);

                if ($existing) {
                    return $this->show($existing);
                }
            }

            throw $exception;
        }
    }

    public function reverse(Transfer $transfer): Transfer
    {
        return DB::transaction(function () use ($transfer): Transfer {
            $locked = Transfer::query()
                ->where('user_id', $transfer->user_id)
                ->whereKey($transfer->id)
                ->lockForUpdate()
                ->first();

            if (! $locked) {
                abort(404);
            }

            if ($locked->status !== 'completed' || $locked->reversed_at !== null) {
                throw ValidationException::withMessages([
                    'status' => ['Only a completed transfer can be reversed once.'],
                ]);
            }

            $user = $locked->user;
            [$fromAccount, $toAccount] = $this->lockAccounts(
                $user,
                $locked->from_account_id,
                $locked->to_account_id,
            );

            $amount = $this->balances->money($locked->amount);
            $destinationBalance = $this->balances->currentBalance($toAccount);

            if (bccomp($destinationBalance, $amount, 2) < 0) {
                throw ValidationException::withMessages([
                    'amount' => ['This transfer cannot be reversed because the destination account no longer has the transferred funds.'],
                ]);
            }

            $this->createLedgerEntry($user, $locked, $fromAccount, 'transfer_in', true);
            $this->createLedgerEntry($user, $locked, $toAccount, 'transfer_out', true);

            $locked->status = 'reversed';
            $locked->reversed_at = now();
            $locked->save();

            $contribution = $locked->savingsContribution;

            if ($contribution && $locked->savingsGoal) {
                $this->goals->reverseTransferContribution($locked->savingsGoal, $contribution);
            }

            return $this->show($locked->refresh());
        });
    }

    /**
     * @return array{0: Account, 1: Account}
     */
    private function lockAccounts(User $user, int $fromAccountId, int $toAccountId): array
    {
        $ids = [$fromAccountId, $toAccountId];
        sort($ids);

        $accounts = Account::query()
            ->where('user_id', $user->id)
            ->whereIn('id', $ids)
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        $fromAccount = $accounts->get($fromAccountId);
        $toAccount = $accounts->get($toAccountId);

        if (! $fromAccount) {
            throw ValidationException::withMessages([
                'from_account_id' => ['The selected source account is invalid.'],
            ]);
        }

        if (! $toAccount) {
            throw ValidationException::withMessages([
                'to_account_id' => ['The selected destination account is invalid.'],
            ]);
        }

        return [$fromAccount, $toAccount];
    }

    private function assertAccountsCanTransfer(Account $fromAccount, Account $toAccount): void
    {
        if (! $fromAccount->is_active) {
            throw ValidationException::withMessages([
                'from_account_id' => ['Archived accounts cannot send transfers.'],
            ]);
        }

        if (! $toAccount->is_active) {
            throw ValidationException::withMessages([
                'to_account_id' => ['Archived accounts cannot receive transfers.'],
            ]);
        }

        if ($fromAccount->currency !== $toAccount->currency) {
            throw ValidationException::withMessages([
                'to_account_id' => ['Both accounts must use the same currency.'],
            ]);
        }
    }

    private function resolveOptionalGoal(User $user, mixed $goalId): ?SavingsGoal
    {
        if ($goalId === null || $goalId === '') {
            return null;
        }

        $goal = SavingsGoal::query()
            ->where('user_id', $user->id)
            ->whereKey((int) $goalId)
            ->first();

        if (! $goal) {
            throw ValidationException::withMessages([
                'savings_goal_id' => ['The selected savings goal is invalid.'],
            ]);
        }

        return $goal;
    }

    private function createLedgerEntry(
        User $user,
        Transfer $transfer,
        Account $account,
        string $type,
        bool $isReversal,
    ): Transaction {
        $transaction = new Transaction([
            'account_id' => $account->id,
            'category_id' => null,
            'type' => $type,
            'amount' => $this->balances->money($transfer->amount),
            'description' => $this->ledgerDescription($transfer, $type, $isReversal),
            'transaction_date' => $transfer->transfer_date->toDateString(),
        ]);
        $transaction->user_id = $user->id;
        $transaction->transfer_id = $transfer->id;
        $transaction->is_reversal = $isReversal;
        $transaction->save();

        return $transaction;
    }

    private function ledgerDescription(Transfer $transfer, string $type, bool $isReversal): string
    {
        $prefix = $isReversal ? 'Reversal of ' : '';
        $direction = $type === 'transfer_out' ? 'Transfer to' : 'Transfer from';
        $base = $transfer->description ?: $transfer->reference_number;

        return trim($prefix.$direction.' '.$base);
    }

    private function parseTransferDate(string $value): Carbon
    {
        return Carbon::parse($value, self::DEFAULT_TIMEZONE)->timezone(self::DEFAULT_TIMEZONE);
    }

    private function makeReferenceNumber(): string
    {
        do {
            $reference = 'TRF-'.now(self::DEFAULT_TIMEZONE)->format('Ymd').'-'.Str::upper(Str::random(6));
        } while (Transfer::query()->where('reference_number', $reference)->exists());

        return $reference;
    }

    private function normalizeIdempotencyKey(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $key = trim($value);

        return $key === '' ? null : $key;
    }

    private function findByIdempotencyKey(User $user, string $key): ?Transfer
    {
        return Transfer::query()
            ->where('user_id', $user->id)
            ->where('idempotency_key', $key)
            ->first();
    }

    private function isUniqueConstraint(QueryException $exception): bool
    {
        return in_array($exception->errorInfo[0] ?? null, ['23000', '23505'], true);
    }
}
