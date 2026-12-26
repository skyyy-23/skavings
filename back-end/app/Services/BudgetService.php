<?php

namespace App\Services;

use App\Models\Budget;
use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BudgetService
{
    public const DEFAULT_TIMEZONE = 'Asia/Manila';

    public function __construct(private readonly AccountBalanceService $balances) {}

    /**
     * @return array{month: int, year: int}
     */
    public function resolvePeriod(?int $month, ?int $year): array
    {
        $now = Carbon::now(self::DEFAULT_TIMEZONE);

        return [
            'month' => $month ?? (int) $now->month,
            'year' => $year ?? (int) $now->year,
        ];
    }

    /**
     * @return Collection<int, Budget>
     */
    public function listFor(User $user, ?int $month = null, ?int $year = null): Collection
    {
        $budgets = Budget::query()
            ->with('category')
            ->where('user_id', $user->id)
            ->when($month !== null, fn ($query) => $query->where('month', $month))
            ->when($year !== null, fn ($query) => $query->where('year', $year))
            ->orderBy('year')
            ->orderBy('month')
            ->orderBy('id')
            ->get();

        return $this->attachCalculations($user, $budgets);
    }

    public function show(Budget $budget): Budget
    {
        $budget->load('category');

        return $this->attachCalculations($budget->user, collect([$budget]))->first();
    }

    /**
     * @param  array{category_id: int, amount: mixed, month: int, year: int}  $data
     */
    public function create(User $user, array $data): Budget
    {
        return DB::transaction(function () use ($user, $data): Budget {
            $category = $this->resolveExpenseCategory($user, (int) $data['category_id'], creating: true);
            $this->assertUniqueBudget($user, $category->id, (int) $data['month'], (int) $data['year']);

            $budget = new Budget([
                'category_id' => $category->id,
                'amount' => $this->balances->money($data['amount']),
                'month' => (int) $data['month'],
                'year' => (int) $data['year'],
            ]);
            $budget->user_id = $user->id;

            try {
                $budget->save();
            } catch (QueryException $exception) {
                $this->rethrowDuplicate($exception);
            }

            return $this->show($budget->refresh());
        });
    }

    /**
     * @param  array{amount?: mixed, category_id?: int, month?: int, year?: int}  $data
     */
    public function update(Budget $budget, array $data): Budget
    {
        return DB::transaction(function () use ($budget, $data): Budget {
            $user = $budget->user;
            $categoryId = (int) ($data['category_id'] ?? $budget->category_id);
            $month = (int) ($data['month'] ?? $budget->month);
            $year = (int) ($data['year'] ?? $budget->year);
            $changingCategory = $categoryId !== $budget->category_id;

            $category = $this->resolveExpenseCategory($user, $categoryId, creating: $changingCategory);
            $this->assertUniqueBudget($user, $category->id, $month, $year, $budget->id);

            $budget->fill([
                'category_id' => $category->id,
                'amount' => array_key_exists('amount', $data)
                    ? $this->balances->money($data['amount'])
                    : $budget->amount,
                'month' => $month,
                'year' => $year,
            ]);

            try {
                $budget->save();
            } catch (QueryException $exception) {
                $this->rethrowDuplicate($exception);
            }

            return $this->show($budget->refresh());
        });
    }

    public function delete(Budget $budget): void
    {
        DB::transaction(function () use ($budget): void {
            $budget->delete();
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function overview(User $user, ?int $month = null, ?int $year = null): array
    {
        $period = $this->resolvePeriod($month, $year);
        $budgets = $this->listFor($user, $period['month'], $period['year']);

        $totalBudget = '0.00';
        $totalSpent = '0.00';
        $overBudgetCount = 0;

        foreach ($budgets as $budget) {
            $totalBudget = bcadd($totalBudget, $this->balances->money($budget->amount), 2);
            $totalSpent = bcadd($totalSpent, $this->balances->money($budget->spent), 2);

            if ($budget->status === 'over_budget') {
                $overBudgetCount++;
            }
        }

        return [
            'month' => $period['month'],
            'year' => $period['year'],
            'timezone' => self::DEFAULT_TIMEZONE,
            'total_budget' => $totalBudget,
            'total_spent' => $totalSpent,
            'total_remaining' => bcsub($totalBudget, $totalSpent, 2),
            'categories_over_budget' => $overBudgetCount,
            'percentage_used' => $this->percentageUsed($totalSpent, $totalBudget),
            'budgets' => $budgets,
        ];
    }

    /**
     * @param  Collection<int, Budget>  $budgets
     * @return Collection<int, Budget>
     */
    private function attachCalculations(User $user, Collection $budgets): Collection
    {
        if ($budgets->isEmpty()) {
            return $budgets;
        }

        $spentByPeriod = [];

        foreach ($budgets->groupBy(fn (Budget $budget) => $budget->year.'-'.$budget->month) as $periodBudgets) {
            /** @var Budget $sample */
            $sample = $periodBudgets->first();
            $spentByPeriod[$sample->year.'-'.$sample->month] = $this->spentByCategory(
                $user,
                $periodBudgets->pluck('category_id')->unique()->all(),
                $sample->month,
                $sample->year,
            );
        }

        return $budgets->each(function (Budget $budget) use ($spentByPeriod): void {
            $spent = $this->balances->money(
                $spentByPeriod[$budget->year.'-'.$budget->month][$budget->category_id] ?? 0,
            );
            $amount = $this->balances->money($budget->amount);
            $remaining = bcsub($amount, $spent, 2);
            $percentage = $this->percentageUsed($spent, $amount);

            $budget->setAttribute('spent', $spent);
            $budget->setAttribute('remaining', $remaining);
            $budget->setAttribute('percentage_used', $percentage);
            $budget->setAttribute('status', $this->statusFor($percentage));
        });
    }

    /**
     * @param  list<int>  $categoryIds
     * @return array<int, string>
     */
    private function spentByCategory(User $user, array $categoryIds, int $month, int $year): array
    {
        if ($categoryIds === []) {
            return [];
        }

        [$from, $to] = $this->monthBounds($month, $year);

        return Transaction::query()
            ->where('user_id', $user->id)
            ->where('type', 'expense')
            ->whereIn('category_id', $categoryIds)
            ->whereDate('transaction_date', '>=', $from)
            ->whereDate('transaction_date', '<=', $to)
            ->toBase()
            ->selectRaw('category_id, COALESCE(SUM(amount), 0) as total')
            ->groupBy('category_id')
            ->pluck('total', 'category_id')
            ->map(fn ($total) => $this->balances->money($total))
            ->all();
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function monthBounds(int $month, int $year): array
    {
        $start = Carbon::create($year, $month, 1, 0, 0, 0, self::DEFAULT_TIMEZONE)->startOfMonth();

        return [
            $start->toDateString(),
            $start->copy()->endOfMonth()->toDateString(),
        ];
    }

    private function percentageUsed(string $spent, string $amount): string
    {
        if (bccomp($amount, '0.00', 2) === 0) {
            return '0.00';
        }

        return bcmul(bcdiv($spent, $amount, 4), '100', 2);
    }

    private function statusFor(string $percentage): string
    {
        if (bccomp($percentage, '100', 2) >= 0) {
            return 'over_budget';
        }

        if (bccomp($percentage, '75', 2) >= 0) {
            return 'warning';
        }

        return 'normal';
    }

    private function resolveExpenseCategory(User $user, int $categoryId, bool $creating): Category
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

        if ($category->type !== 'expense') {
            throw ValidationException::withMessages([
                'category_id' => ['Budgets can only be created for expense categories.'],
            ]);
        }

        if ($creating && ! $category->is_active) {
            throw ValidationException::withMessages([
                'category_id' => ['Archived categories cannot be used for new budgets.'],
            ]);
        }

        return $category;
    }

    private function assertUniqueBudget(
        User $user,
        int $categoryId,
        int $month,
        int $year,
        ?int $ignoreId = null,
    ): void {
        $exists = Budget::query()
            ->where('user_id', $user->id)
            ->where('category_id', $categoryId)
            ->where('month', $month)
            ->where('year', $year)
            ->when($ignoreId !== null, fn ($query) => $query->where('id', '!=', $ignoreId))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'category_id' => ['A budget already exists for this category in the selected month.'],
            ]);
        }
    }

    private function rethrowDuplicate(QueryException $exception): never
    {
        $sqlState = $exception->errorInfo[0] ?? null;

        if (in_array($sqlState, ['23000', '23505'], true)) {
            throw ValidationException::withMessages([
                'category_id' => ['A budget already exists for this category in the selected month.'],
            ]);
        }

        throw $exception;
    }
}
