import { useEffect, useState } from 'react'
import { AccountOverview } from '@/components/dashboard/AccountOverview'
import { CashFlowChart } from '@/components/dashboard/CashFlowChart'
import { DashboardBudgetOverview } from '@/components/dashboard/DashboardBudgetOverview'
import { DashboardDateFilter } from '@/components/dashboard/DashboardDateFilter'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { DashboardSkeleton } from '@/components/dashboard/DashboardSkeleton'
import { ExpenseBreakdownChart } from '@/components/dashboard/ExpenseBreakdownChart'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { SummaryCard } from '@/components/dashboard/SummaryCard'
import { EmptyState, ErrorState } from '@/components/PageState'
import { HealthStatusCard } from '@/components/HealthStatusCard'
import { useAuth } from '@/context/AuthContext'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { getDashboardOverview } from '@/lib/finance-api'
import type { DashboardOverview, DashboardQuery } from '@/types/dashboard'

export function DashboardPage() {
  const { user } = useAuth()
  const [query, setQuery] = useState<DashboardQuery>({ period: 'this_month' })
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const waitingForCustomRange = query.period === 'custom' && (!query.from || !query.to)
  const customRangeInvalid = Boolean(
    query.period === 'custom' && query.from && query.to && query.to < query.from,
  )

  const shouldFetch = !waitingForCustomRange && !customRangeInvalid

  useEffect(() => {
    if (!shouldFetch) {
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    getDashboardOverview(query)
      .then((data) => {
        if (!cancelled) {
          setOverview(data)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Unable to load the dashboard.'))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [query, shouldFetch])

  return (
    <div className="space-y-6">
      <DashboardHeader name={user?.name} period={overview?.period} />
      <DashboardDateFilter value={query} onChange={setQuery} />

      {waitingForCustomRange ? (
        <EmptyState
          title="Choose a custom date range"
          description="Select both a start date and an end date to update the dashboard."
        />
      ) : null}

      {customRangeInvalid ? (
        <ErrorState
          title="Invalid date range"
          description="The end date must be on or after the start date."
        />
      ) : null}

      {shouldFetch && loading ? <DashboardSkeleton /> : null}
      {shouldFetch && !loading && error ? <ErrorState title="Dashboard unavailable" description={error} /> : null}

      {shouldFetch && !loading && !error && overview ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Total Balance"
              amount={overview.total_balance}
              hint="All-time, including archived accounts"
            />
            <SummaryCard
              label="Total Income"
              amount={overview.total_income}
              hint="Selected period"
              amountClassName="text-brand-accent"
            />
            <SummaryCard
              label="Total Expenses"
              amount={overview.total_expenses}
              hint="Selected period"
              amountClassName="text-destructive"
            />
            <SummaryCard label="Net Cash Flow" amount={overview.net_cash_flow} hint="Income minus expenses" />
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <CashFlowChart data={overview.income_expense_trend} />
            <ExpenseBreakdownChart data={overview.expense_breakdown} />
          </section>

          <DashboardBudgetOverview />

          <section className="grid gap-4 xl:grid-cols-2">
            <AccountOverview accounts={overview.accounts} />
            <RecentTransactions transactions={overview.recent_transactions} />
          </section>
        </>
      ) : null}

      <HealthStatusCard />
    </div>
  )
}
