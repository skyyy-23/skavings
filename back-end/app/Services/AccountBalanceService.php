<?php

namespace App\Services;

use App\Models\Account;
use Illuminate\Support\Collection;

class AccountBalanceService
{
    public function money(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '0.00';
        }

        if (is_float($value)) {
            return bcadd(sprintf('%.8F', $value), '0', 2);
        }

        return bcadd((string) $value, '0', 2);
    }

    public function fromTotals(
        mixed $openingBalance,
        mixed $incomeTotal,
        mixed $expenseTotal,
        mixed $transferInTotal = 0,
        mixed $transferOutTotal = 0,
    ): string {
        $credits = bcadd(
            bcadd($this->money($openingBalance), $this->money($incomeTotal), 2),
            $this->money($transferInTotal),
            2,
        );
        $debits = bcadd($this->money($expenseTotal), $this->money($transferOutTotal), 2);

        return bcsub($credits, $debits, 2);
    }

    public function currentBalance(Account $account): string
    {
        $totals = $account->transactions()
            ->toBase()
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income_total")
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense_total")
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'transfer_in' THEN amount ELSE 0 END), 0) as transfer_in_total")
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'transfer_out' THEN amount ELSE 0 END), 0) as transfer_out_total")
            ->first();

        return $this->fromTotals(
            $account->opening_balance,
            $totals->income_total ?? 0,
            $totals->expense_total ?? 0,
            $totals->transfer_in_total ?? 0,
            $totals->transfer_out_total ?? 0,
        );
    }

    /**
     * @param  Collection<int, Account>  $accounts
     * @return Collection<int, Account>
     */
    public function attachCurrentBalances(Collection $accounts): Collection
    {
        return $accounts->each(function (Account $account): void {
            $account->setAttribute(
                'current_balance',
                $this->fromTotals(
                    $account->opening_balance,
                    $account->income_total ?? 0,
                    $account->expense_total ?? 0,
                    $account->transfer_in_total ?? 0,
                    $account->transfer_out_total ?? 0,
                ),
            );
        });
    }

    public function attachCurrentBalance(Account $account): Account
    {
        $account->setAttribute('current_balance', $this->currentBalance($account));

        return $account;
    }
}
