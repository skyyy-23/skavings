<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TransactionService
{
    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginateFor(User $user, array $filters): LengthAwarePaginator
    {
        $sort = ($filters['sort'] ?? 'desc') === 'asc' ? 'asc' : 'desc';
        $perPage = min(max((int) ($filters['per_page'] ?? 15), 1), 50);

        return Transaction::query()
            ->where('user_id', $user->id)
            ->with(['account', 'category', 'transfer'])
            ->when($filters['type'] ?? null, fn ($query, $type) => $query->where('type', $type))
            ->when($filters['account_id'] ?? null, fn ($query, $accountId) => $query->where('account_id', $accountId))
            ->when($filters['category_id'] ?? null, fn ($query, $categoryId) => $query->where('category_id', $categoryId))
            ->when($filters['date_from'] ?? null, fn ($query, $date) => $query->whereDate('transaction_date', '>=', $date))
            ->when($filters['date_to'] ?? null, fn ($query, $date) => $query->whereDate('transaction_date', '<=', $date))
            ->when($filters['search'] ?? null, function ($query, $search): void {
                $query->where('description', 'like', '%'.$search.'%');
            })
            ->orderBy('transaction_date', $sort)
            ->orderBy('id', $sort)
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(User $user, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $data): Transaction {
            $account = $this->lockOwnedAccount($user, (int) $data['account_id']);
            $category = $this->resolveVisibleCategory($user, (int) $data['category_id']);

            $this->assertAccountAcceptsNewTransactions($account);
            $this->assertCategoryUsable($category, (string) $data['type'], creating: true);

            $transaction = new Transaction($data);
            $transaction->user_id = $user->id;
            $transaction->save();

            return $transaction->load(['account', 'category']);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Transaction $transaction, array $data): Transaction
    {
        return DB::transaction(function () use ($transaction, $data): Transaction {
            $this->assertMutable($transaction);
            $user = $transaction->user;
            $accountId = (int) ($data['account_id'] ?? $transaction->account_id);
            $categoryId = (int) ($data['category_id'] ?? $transaction->category_id);
            $type = (string) ($data['type'] ?? $transaction->type);

            $account = $this->lockOwnedAccount($user, $accountId);
            $category = $this->resolveVisibleCategory($user, $categoryId);

            if ($accountId !== $transaction->account_id) {
                $this->assertAccountAcceptsNewTransactions($account);
            }

            $this->assertCategoryUsable(
                $category,
                $type,
                creating: $categoryId !== $transaction->category_id,
            );

            $transaction->fill($data);
            $transaction->save();

            return $transaction->load(['account', 'category']);
        });
    }

    public function delete(Transaction $transaction): void
    {
        DB::transaction(function () use ($transaction): void {
            $this->assertMutable($transaction);
            $this->lockOwnedAccount($transaction->user, $transaction->account_id);
            $transaction->delete();
        });
    }

    private function assertMutable(Transaction $transaction): void
    {
        if ($transaction->isTransferEntry()) {
            throw ValidationException::withMessages([
                'transaction' => ['Transfer ledger entries cannot be edited or deleted. Reverse the transfer instead.'],
            ]);
        }
    }

    private function lockOwnedAccount(User $user, int $accountId): Account
    {
        $account = Account::query()
            ->where('user_id', $user->id)
            ->whereKey($accountId)
            ->lockForUpdate()
            ->first();

        if (! $account) {
            throw ValidationException::withMessages([
                'account_id' => ['The selected account is invalid.'],
            ]);
        }

        return $account;
    }

    private function resolveVisibleCategory(User $user, int $categoryId): Category
    {
        $category = Category::query()
            ->visibleTo($user)
            ->whereKey($categoryId)
            ->first();

        if (! $category) {
            throw ValidationException::withMessages([
                'category_id' => ['The selected category is invalid.'],
            ]);
        }

        return $category;
    }

    private function assertAccountAcceptsNewTransactions(Account $account): void
    {
        if (! $account->is_active) {
            throw ValidationException::withMessages([
                'account_id' => ['Archived accounts cannot receive new transactions.'],
            ]);
        }
    }

    private function assertCategoryUsable(Category $category, string $type, bool $creating): void
    {
        if ($category->type !== $type) {
            throw ValidationException::withMessages([
                'category_id' => ['The category type must match the transaction type.'],
            ]);
        }

        if ($creating && ! $category->is_active) {
            throw ValidationException::withMessages([
                'category_id' => ['Archived categories cannot be used for new transactions.'],
            ]);
        }
    }
}
