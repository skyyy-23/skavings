import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { EmptyState } from '@/components/PageState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMoney } from '@/lib/money'
import type { TrendPoint } from '@/types/dashboard'

type CashFlowChartProps = {
  data: TrendPoint[]
}

function formatTrendLabel(label: string): string {
  if (/^\d{4}-\d{2}$/.test(label)) {
    const [year, month] = label.split('-').map(Number)
    return new Date(year, month - 1, 1).toLocaleDateString('en-PH', {
      month: 'short',
      year: 'numeric',
    })
  }

  return new Date(`${label}T00:00:00`).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  })
}

export function CashFlowChart({ data }: CashFlowChartProps) {
  const hasValues = data.some((point) => point.income !== '0.00' || point.expenses !== '0.00')
  const chartData = data.map((point) => ({
    ...point,
    displayLabel: formatTrendLabel(point.label),
    incomeValue: Number.parseFloat(point.income),
    expensesValue: Number.parseFloat(point.expenses),
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Income vs. Expenses</CardTitle>
        <CardDescription>Period totals from your recorded transactions.</CardDescription>
      </CardHeader>
      <CardContent>
        {!hasValues ? (
          <EmptyState
            title="No cash flow yet"
            description="Income and expense transactions in this period will appear here."
          />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D9E3E0" />
                <XAxis dataKey="displayLabel" tick={{ fontSize: 12 }} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(_value, name, item) => {
                    const payload = item.payload as TrendPoint
                    const amount = name === 'Income' ? payload.income : payload.expenses
                    return [formatMoney(amount), String(name)]
                  }}
                />
                <Legend />
                <Bar dataKey="incomeValue" name="Income" fill="#36B887" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expensesValue" name="Expenses" fill="#102B36" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
