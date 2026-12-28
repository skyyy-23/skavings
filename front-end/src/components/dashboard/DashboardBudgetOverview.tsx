import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandLoader } from '@/components/BrandLoader'
import { BudgetProgress } from '@/components/budgets/BudgetProgress'
import { EmptyState, ErrorState } from '@/components/PageState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { monthLabels } from '@/lib/category-icons'
import { formatMoney } from '@/lib/money'
import { getBudgetOverview } from '@/lib/finance-api'
import type { BudgetOverview } from '@/types/finance'

export function DashboardBudgetOverview() {
  const [overview, setOverview] = useState<BudgetOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getBudgetOverview()
      .then((data) => {
        if (!cancelled) {
          setOverview(data)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getApiErrorMessage(err, 'Unable to load budget summary.'))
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
  }, [])

  const preview = overview?.budgets.slice(0, 3) ?? []
  const periodLabel = overview
    ? `${monthLabels[overview.month - 1]} ${overview.year}`
    : 'This month'

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Monthly budgets</CardTitle>
          <CardDescription>{periodLabel} spending against allocated category limits.</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/budgets">Manage</Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <BrandLoader size="sm" label="Loading budget summary" className="py-6" />
        ) : null}
        {error ? <ErrorState title="Budgets unavailable" description={error} /> : null}
        {!loading && !error && overview && overview.budgets.length === 0 ? (
          <EmptyState
            title="No budgets this month"
            description="Create a monthly category budget to track spending here."
          />
        ) : null}
        {!loading && !error && overview && overview.budgets.length > 0 ? (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Budget</p>
                <p className="font-semibold text-brand">{formatMoney(overview.total_budget)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Spent</p>
                <p className="font-semibold text-destructive">{formatMoney(overview.total_spent)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Remaining</p>
                <p
                  className={`font-semibold ${
                    Number.parseFloat(overview.total_remaining) < 0 ? 'text-destructive' : 'text-brand-accent'
                  }`}
                >
                  {formatMoney(overview.total_remaining)}
                </p>
              </div>
            </div>
            <div className="space-y-4">
              {preview.map((budget) => (
                <BudgetProgress key={budget.id} budget={budget} compact />
              ))}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}
