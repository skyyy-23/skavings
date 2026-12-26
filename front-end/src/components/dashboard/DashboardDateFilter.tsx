import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { DashboardPeriodPreset, DashboardQuery } from '@/types/dashboard'

const presets: Array<{ id: DashboardPeriodPreset; label: string }> = [
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_30_days', label: 'Last 30 Days' },
  { id: 'this_year', label: 'This Year' },
  { id: 'custom', label: 'Custom' },
]

type DashboardDateFilterProps = {
  value: DashboardQuery
  onChange: (value: DashboardQuery) => void
}

export function DashboardDateFilter({ value, onChange }: DashboardDateFilterProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            size="sm"
            variant={value.period === preset.id ? 'default' : 'outline'}
            onClick={() =>
              onChange({
                period: preset.id,
                from: preset.id === 'custom' ? value.from : undefined,
                to: preset.id === 'custom' ? value.to : undefined,
              })
            }
          >
            {preset.label}
          </Button>
        ))}
      </div>

      {value.period === 'custom' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="dashboard-from">From</Label>
            <Input
              id="dashboard-from"
              type="date"
              value={value.from ?? ''}
              onChange={(event) => onChange({ ...value, from: event.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dashboard-to">To</Label>
            <Input
              id="dashboard-to"
              type="date"
              value={value.to ?? ''}
              onChange={(event) => onChange({ ...value, to: event.target.value })}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
