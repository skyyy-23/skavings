<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Carbon\Carbon;
use Carbon\CarbonPeriod;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    public const DEFAULT_TIMEZONE = 'Asia/Manila';

    public const PRESETS = [
        'this_month',
        'last_month',
        'last_30_days',
        'this_year',
        'custom',
    ];

    public function __construct(private readonly AccountBalanceService $balances) {}

    /**
     * @param  array{period?: string|null, from?: string|null, to?: string|null}  $filters
     * @return array<string, mixed>
     */
    public function overview(User $user, array $filters): array
    {
        $period = $this->resolvePeriod($filters);
        $from = $period['from'];
        $to = $period['to'];

        $accounts = $user->accounts()
            ->withSum(['transactions as income_total' => fn ($query) => $query->where('type', 'income')], 'amount')
            ->withSum(['transactions as expense_total' => fn ($query) => $query->where('type', 'expense')], 'amount')
            ->withSum(['transactions as transfer_in_total' => fn ($query) => $query->where('type', 'transfer_in')], 'amount')
            ->withSum(['transactions as transfer_out_total' => fn ($query) => $query->where('type', 'transfer_out')], 'amount')
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get();

        $this->balances->attachCurrentBalances($accounts);

        $totalBalance = '0.00';
        foreach ($accounts as $account) {
            $totalBalance = bcadd($totalBalance, $this->balances->money($account->current_balance), 2);
        }

        $periodTotals = Transaction::query()
            ->where('user_id', $user->id)
            ->whereDate('transaction_date', '>=', $from)
            ->whereDate('transaction_date', '<=', $to)
            ->toBase()
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income_total")
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense_total")
            ->first();

        $totalIncome = $this->balances->money($periodTotals->income_total ?? 0);
        $totalExpenses = $this->balances->money($periodTotals->expense_total ?? 0);

        return [
            'total_balance' => $totalBalance,
            'total_income' => $totalIncome,
            'total_expenses' => $totalExpenses,
            'net_cash_flow' => bcsub($totalIncome, $totalExpenses, 2),
            'period' => $period,
            'income_expense_trend' => $this->incomeExpenseTrend($user, $from, $to, $period['granularity']),
            'expense_breakdown' => $this->expenseBreakdown($user, $from, $to, $totalExpenses),
            'accounts' => $accounts,
            'recent_transactions' => $user->transactions()
                ->with(['account', 'category', 'transfer'])
                ->orderByDesc('transaction_date')
                ->orderByDesc('id')
                ->limit(8)
                ->get(),
        ];
    }

    /**
     * @param  array{period?: string|null, from?: string|null, to?: string|null}  $filters
     * @return array{preset: string, from: string, to: string, timezone: string, granularity: string}
     */
    public function resolvePeriod(array $filters): array
    {
        $timezone = self::DEFAULT_TIMEZONE;
        $now = Carbon::now($timezone);
        $preset = $filters['period'] ?? null;

        if (($filters['from'] ?? null) && ($filters['to'] ?? null) && ($preset === null || $preset === 'custom')) {
            $preset = 'custom';
            $from = Carbon::parse($filters['from'], $timezone)->startOfDay();
            $to = Carbon::parse($filters['to'], $timezone)->startOfDay();
        } else {
            $preset = $preset ?: 'this_month';

            [$from, $to] = match ($preset) {
                'last_month' => [
                    $now->copy()->subMonthNoOverflow()->startOfMonth(),
                    $now->copy()->subMonthNoOverflow()->endOfMonth()->startOfDay(),
                ],
                'last_30_days' => [
                    $now->copy()->subDays(29)->startOfDay(),
                    $now->copy()->startOfDay(),
                ],
                'this_year' => [
                    $now->copy()->startOfYear(),
                    $now->copy()->endOfYear()->startOfDay(),
                ],
                default => [
                    $now->copy()->startOfMonth(),
                    $now->copy()->endOfMonth()->startOfDay(),
                ],
            };
        }

        $granularity = $from->diffInDays($to) > 62 ? 'month' : 'day';

        return [
            'preset' => $preset,
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'timezone' => $timezone,
            'granularity' => $granularity,
        ];
    }

    /**
     * @return list<array{label: string, income: string, expenses: string}>
     */
    private function incomeExpenseTrend(User $user, string $from, string $to, string $granularity): array
    {
        $bucketExpression = $this->bucketExpression($granularity);

        $rows = Transaction::query()
            ->where('user_id', $user->id)
            ->whereDate('transaction_date', '>=', $from)
            ->whereDate('transaction_date', '<=', $to)
            ->toBase()
            ->selectRaw("{$bucketExpression} as bucket")
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income_total")
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expense_total")
            ->groupBy('bucket')
            ->orderBy('bucket')
            ->get()
            ->keyBy(fn ($row) => $this->normalizeBucket((string) $row->bucket, $granularity));

        $trend = [];
        foreach ($this->buckets($from, $to, $granularity) as $bucket) {
            $row = $rows->get($bucket);
            $trend[] = [
                'label' => $bucket,
                'income' => $this->balances->money($row->income_total ?? 0),
                'expenses' => $this->balances->money($row->expense_total ?? 0),
            ];
        }

        return $trend;
    }

    /**
     * @return list<array{category_id: int, name: string, icon: string|null, color: string|null, amount: string, percentage: string}>
     */
    private function expenseBreakdown(User $user, string $from, string $to, string $totalExpenses): array
    {
        $rows = Transaction::query()
            ->where('user_id', $user->id)
            ->where('type', 'expense')
            ->whereDate('transaction_date', '>=', $from)
            ->whereDate('transaction_date', '<=', $to)
            ->toBase()
            ->selectRaw('category_id, COALESCE(SUM(amount), 0) as total')
            ->groupBy('category_id')
            ->orderByDesc('total')
            ->get();

        if ($rows->isEmpty()) {
            return [];
        }

        $categories = Category::query()
            ->whereIn('id', $rows->pluck('category_id'))
            ->where(function ($query) use ($user): void {
                $query->whereNull('user_id')->orWhere('user_id', $user->id);
            })
            ->get()
            ->keyBy('id');

        return $rows->map(function ($row) use ($categories, $totalExpenses): array {
            $category = $categories->get($row->category_id);
            $amount = $this->balances->money($row->total);
            $percentage = bccomp($totalExpenses, '0.00', 2) === 0
                ? '0.00'
                : bcmul(bcdiv($amount, $totalExpenses, 4), '100', 2);

            return [
                'category_id' => (int) $row->category_id,
                'name' => $category?->name ?? 'Uncategorized',
                'icon' => $category?->icon,
                'color' => $category?->color,
                'amount' => $amount,
                'percentage' => $percentage,
            ];
        })->values()->all();
    }

    private function bucketExpression(string $granularity): string
    {
        $driver = DB::connection()->getDriverName();

        if ($granularity === 'day') {
            return $driver === 'sqlite'
                ? "strftime('%Y-%m-%d', transaction_date)"
                : 'DATE(transaction_date)';
        }

        return $driver === 'sqlite'
            ? "strftime('%Y-%m', transaction_date)"
            : "DATE_FORMAT(transaction_date, '%Y-%m')";
    }

    private function normalizeBucket(string $bucket, string $granularity): string
    {
        return $granularity === 'month' ? substr($bucket, 0, 7) : substr($bucket, 0, 10);
    }

    /**
     * @return list<string>
     */
    private function buckets(string $from, string $to, string $granularity): array
    {
        $timezone = self::DEFAULT_TIMEZONE;
        $start = Carbon::parse($from, $timezone)->startOfDay();
        $end = Carbon::parse($to, $timezone)->startOfDay();

        if ($granularity === 'month') {
            $start = $start->copy()->startOfMonth();
            $end = $end->copy()->startOfMonth();
            $period = CarbonPeriod::create($start, '1 month', $end);

            return collect($period)->map(fn (Carbon $date) => $date->format('Y-m'))->all();
        }

        $period = CarbonPeriod::create($start, '1 day', $end);

        return collect($period)->map(fn (Carbon $date) => $date->toDateString())->all();
    }
}
