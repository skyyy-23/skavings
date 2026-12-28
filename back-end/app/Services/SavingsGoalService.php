<?php

namespace App\Services;

use App\Models\SavingsContribution;
use App\Models\SavingsGoal;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SavingsGoalService
{
    public function __construct(private readonly AccountBalanceService $balances) {}

    /**
     * @return Collection<int, SavingsGoal>
     */
    public function listFor(User $user): Collection
    {
        return SavingsGoal::query()
            ->where('user_id', $user->id)
            ->orderByRaw("CASE WHEN status = 'active' THEN 0 ELSE 1 END")
            ->orderBy('target_date')
            ->orderBy('id')
            ->get()
            ->each(fn (SavingsGoal $goal) => $this->attachProgress($goal));
    }

    public function show(SavingsGoal $goal): SavingsGoal
    {
        $goal->load(['contributions' => fn ($query) => $query->orderByDesc('contribution_date')->orderByDesc('id')]);

        return $this->attachProgress($goal);
    }

    /**
     * @param  array{name: string, description?: string|null, target_amount: mixed, target_date?: string|null}  $data
     */
    public function create(User $user, array $data): SavingsGoal
    {
        return DB::transaction(function () use ($user, $data): SavingsGoal {
            $goal = new SavingsGoal([
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                'target_amount' => $this->balances->money($data['target_amount']),
                'target_date' => $data['target_date'] ?? null,
            ]);
            $goal->user_id = $user->id;
            $goal->current_amount = '0.00';
            $goal->status = 'active';
            $goal->save();

            return $this->show($goal->refresh());
        });
    }

    /**
     * @param  array{name?: string, description?: string|null, target_amount?: mixed, target_date?: string|null}  $data
     */
    public function update(SavingsGoal $goal, array $data): SavingsGoal
    {
        return DB::transaction(function () use ($goal, $data): SavingsGoal {
            $locked = $this->lockGoal($goal->id, $goal->user_id);
            $current = $this->recalculateCurrentAmount($locked);
            $target = array_key_exists('target_amount', $data)
                ? $this->balances->money($data['target_amount'])
                : $this->balances->money($locked->target_amount);

            if (bccomp($target, $current, 2) < 0) {
                throw ValidationException::withMessages([
                    'target_amount' => ['Target amount cannot be lower than the amount already saved.'],
                ]);
            }

            $locked->fill([
                'name' => $data['name'] ?? $locked->name,
                'description' => array_key_exists('description', $data) ? $data['description'] : $locked->description,
                'target_amount' => $target,
                'target_date' => array_key_exists('target_date', $data) ? $data['target_date'] : $locked->target_date,
            ]);
            $locked->current_amount = $current;
            $locked->status = $this->statusFor($current, $target, $locked->status);
            $locked->save();

            return $this->show($locked->refresh());
        });
    }

    public function delete(SavingsGoal $goal): void
    {
        DB::transaction(function () use ($goal): void {
            $locked = $this->lockGoal($goal->id, $goal->user_id);
            if ($locked->contributions()->whereNotNull('transfer_id')->exists()) {
                throw ValidationException::withMessages([
                    'goal' => ['This goal has transfer-linked contributions. Reverse those transfers before deleting the goal.'],
                ]);
            }

            $locked->contributions()->delete();
            $locked->delete();
        });
    }

    /**
     * @return Collection<int, SavingsContribution>
     */
    public function contributionsFor(SavingsGoal $goal): Collection
    {
        return $goal->contributions()
            ->orderByDesc('contribution_date')
            ->orderByDesc('id')
            ->get();
    }

    /**
     * @param  array{amount: mixed, contribution_date: string, note?: string|null}  $data
     */
    public function addContribution(SavingsGoal $goal, array $data): SavingsContribution
    {
        return DB::transaction(function () use ($goal, $data): SavingsContribution {
            $locked = $this->lockGoal($goal->id, $goal->user_id);
            $current = $this->recalculateCurrentAmount($locked);
            $target = $this->balances->money($locked->target_amount);
            $amount = $this->balances->money($data['amount']);
            $remaining = bcsub($target, $current, 2);

            if ($locked->status === 'completed' || bccomp($remaining, '0.00', 2) <= 0) {
                throw ValidationException::withMessages([
                    'amount' => ['Completed goals cannot receive additional contributions until they are reopened.'],
                ]);
            }

            if (bccomp($amount, $remaining, 2) > 0) {
                throw ValidationException::withMessages([
                    'amount' => ['Contribution cannot exceed the remaining target amount.'],
                ]);
            }

            $contribution = new SavingsContribution([
                'amount' => $amount,
                'contribution_date' => $data['contribution_date'],
                'note' => $data['note'] ?? null,
            ]);
            $contribution->savings_goal_id = $locked->id;
            $contribution->save();

            $this->syncGoalTotals($locked);

            return $contribution->refresh();
        });
    }

    /**
     * @param  array{amount: mixed, contribution_date: string, note?: string|null, transfer_id: int}  $data
     */
    public function addTransferContribution(SavingsGoal $goal, array $data): SavingsContribution
    {
        $locked = $this->lockGoal($goal->id, $goal->user_id);
        $current = $this->recalculateCurrentAmount($locked);
        $target = $this->balances->money($locked->target_amount);
        $amount = $this->balances->money($data['amount']);
        $remaining = bcsub($target, $current, 2);

        if ($locked->status === 'completed' || bccomp($remaining, '0.00', 2) <= 0) {
            throw ValidationException::withMessages([
                'savings_goal_id' => ['Completed goals cannot receive additional contributions until they are reopened.'],
            ]);
        }

        if (bccomp($amount, $remaining, 2) > 0) {
            throw ValidationException::withMessages([
                'amount' => ['Contribution cannot exceed the remaining target amount.'],
            ]);
        }

        $contribution = new SavingsContribution([
            'amount' => $amount,
            'contribution_date' => $data['contribution_date'],
            'note' => $data['note'] ?? null,
        ]);
        $contribution->savings_goal_id = $locked->id;
        $contribution->transfer_id = $data['transfer_id'];
        $contribution->save();

        $this->syncGoalTotals($locked);

        return $contribution->refresh();
    }

    public function reverseTransferContribution(SavingsGoal $goal, SavingsContribution $contribution): void
    {
        $locked = $this->lockGoal($goal->id, $goal->user_id);

        if ($contribution->reversed_at !== null) {
            return;
        }

        $contribution->reversed_at = now();
        $contribution->save();
        $this->syncGoalTotals($locked, reopenIfBelowTarget: true);
    }

    public function deleteContribution(SavingsGoal $goal, SavingsContribution $contribution): SavingsGoal
    {
        return DB::transaction(function () use ($goal, $contribution): SavingsGoal {
            $locked = $this->lockGoal($goal->id, $goal->user_id);

            if ($contribution->savings_goal_id !== $locked->id) {
                abort(404);
            }

            if ($contribution->transfer_id !== null) {
                throw ValidationException::withMessages([
                    'contribution' => ['This contribution came from a transfer. Reverse the transfer instead of deleting it.'],
                ]);
            }

            $contribution->delete();
            $this->syncGoalTotals($locked, reopenIfBelowTarget: true);

            return $this->show($locked->refresh());
        });
    }

    public function reopen(SavingsGoal $goal): SavingsGoal
    {
        return DB::transaction(function () use ($goal): SavingsGoal {
            $locked = $this->lockGoal($goal->id, $goal->user_id);

            if ($locked->status !== 'completed') {
                throw ValidationException::withMessages([
                    'status' => ['Only completed goals can be reopened.'],
                ]);
            }

            $locked->status = 'active';
            $locked->save();

            return $this->show($locked->refresh());
        });
    }

    public function attachProgress(SavingsGoal $goal): SavingsGoal
    {
        $current = $this->balances->money($goal->current_amount);
        $target = $this->balances->money($goal->target_amount);
        $remaining = bcsub($target, $current, 2);

        if (bccomp($remaining, '0.00', 2) < 0) {
            $remaining = '0.00';
        }

        $goal->setAttribute('remaining_amount', $remaining);
        $goal->setAttribute('progress_percentage', $this->progressPercentage($current, $target));

        return $goal;
    }

    private function lockGoal(int $goalId, int $userId): SavingsGoal
    {
        $goal = SavingsGoal::query()
            ->where('user_id', $userId)
            ->whereKey($goalId)
            ->lockForUpdate()
            ->first();

        if (! $goal) {
            abort(404);
        }

        return $goal;
    }

    private function recalculateCurrentAmount(SavingsGoal $goal): string
    {
        $total = $goal->contributions()->whereNull('reversed_at')->toBase()->sum('amount');

        return $this->balances->money($total);
    }

    private function syncGoalTotals(SavingsGoal $goal, bool $reopenIfBelowTarget = false): void
    {
        $current = $this->recalculateCurrentAmount($goal);
        $target = $this->balances->money($goal->target_amount);

        $goal->current_amount = $current;

        if (bccomp($current, $target, 2) >= 0) {
            $goal->status = 'completed';
        } elseif ($reopenIfBelowTarget || $goal->status === 'completed') {
            $goal->status = 'active';
        }

        $goal->save();
    }

    private function statusFor(string $current, string $target, string $existingStatus): string
    {
        if (bccomp($current, $target, 2) >= 0) {
            return 'completed';
        }

        return $existingStatus === 'completed' ? 'active' : $existingStatus;
    }

    private function progressPercentage(string $current, string $target): string
    {
        if (bccomp($target, '0.00', 2) === 0) {
            return '0.00';
        }

        $hundredths = bcdiv(bcmul($current, '10000', 0), $target, 2);
        $rounded = bcadd($hundredths, '0.50', 0);
        $percentage = bcdiv($rounded, '100', 2);

        return bccomp($percentage, '100.00', 2) > 0 ? '100.00' : $percentage;
    }
}
