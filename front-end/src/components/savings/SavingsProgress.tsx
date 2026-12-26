import { formatMoney } from '@/lib/money'
import type { SavingsGoal } from '@/types/finance'

type SavingsProgressProps = {
  goal: SavingsGoal
}

export function SavingsProgress({ goal }: SavingsProgressProps) {
  const percentage = Number.parseFloat(goal.progress_percentage)
  const width = Number.isFinite(percentage) ? Math.min(Math.max(percentage, 0), 100) : 0
  const completed = goal.status === 'completed'

  return (
    <div className="space-y-3">
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${completed ? 'bg-brand-accent' : 'bg-brand'}`}
          style={{ width: `${width}%` }}
        />
      </div>
      <div className="grid gap-2 text-sm sm:grid-cols-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Saved</p>
          <p className="font-medium text-brand-accent">{formatMoney(goal.current_amount)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Target</p>
          <p className="font-medium text-brand">{formatMoney(goal.target_amount)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Remaining</p>
          <p className="font-medium text-brand">{formatMoney(goal.remaining_amount)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Progress</p>
          <p className="font-medium text-brand">{goal.progress_percentage}%</p>
        </div>
      </div>
    </div>
  )
}
