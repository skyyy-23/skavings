import { categoryIcons } from '@/lib/category-icons'
import { formatMoney } from '@/lib/money'
import type { Budget, BudgetStatus } from '@/types/finance'
import { Badge } from '@/components/ui/badge'

const statusCopy: Record<BudgetStatus, string> = {
  normal: 'On track',
  warning: 'Approaching limit',
  over_budget: 'Over budget',
}

const statusBarClass: Record<BudgetStatus, string> = {
  normal: 'bg-brand-accent',
  warning: 'bg-amber-500',
  over_budget: 'bg-destructive',
}

const statusBadgeVariant: Record<BudgetStatus, 'success' | 'outline' | 'danger'> = {
  normal: 'success',
  warning: 'outline',
  over_budget: 'danger',
}

type BudgetProgressProps = {
  budget: Budget
  compact?: boolean
}

export function BudgetProgress({ budget, compact = false }: BudgetProgressProps) {
  const percentage = Number.parseFloat(budget.percentage_used)
  const width = Number.isFinite(percentage) ? Math.min(Math.max(percentage, 0), 100) : 0
  const Icon = budget.category?.icon ? categoryIcons[budget.category.icon] : undefined
  const remainingNegative = Number.parseFloat(budget.remaining) < 0

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: budget.category?.color ?? '#36B887' }}
          />
          {Icon ? <Icon className="size-4 text-muted-foreground" aria-hidden="true" /> : null}
          <div>
            <p className="font-medium text-brand">{budget.category?.name ?? 'Category'}</p>
            {compact ? null : (
              <p className="text-xs text-muted-foreground">
                {formatMoney(budget.spent)} spent of {formatMoney(budget.amount)}
              </p>
            )}
          </div>
        </div>
        <Badge variant={statusBadgeVariant[budget.status]}>{statusCopy[budget.status]}</Badge>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${statusBarClass[budget.status]}`}
          style={{ width: `${width}%` }}
        />
      </div>

      <div className={`grid gap-2 text-sm ${compact ? 'grid-cols-2' : 'sm:grid-cols-4'}`}>
        {compact ? (
          <>
            <p className="text-muted-foreground">
              {formatMoney(budget.spent)} / {formatMoney(budget.amount)}
            </p>
            <p className={`text-right font-medium ${remainingNegative ? 'text-destructive' : 'text-brand'}`}>
              {budget.percentage_used}% used
            </p>
          </>
        ) : (
          <>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Budget</p>
              <p className="font-medium text-brand">{formatMoney(budget.amount)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Spent</p>
              <p className="font-medium text-destructive">{formatMoney(budget.spent)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Remaining</p>
              <p className={`font-medium ${remainingNegative ? 'text-destructive' : 'text-brand-accent'}`}>
                {formatMoney(budget.remaining)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Used</p>
              <p className="font-medium text-brand">{budget.percentage_used}%</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
