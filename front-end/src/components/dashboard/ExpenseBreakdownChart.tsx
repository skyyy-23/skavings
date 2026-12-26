import {
  Banknote,
  Briefcase,
  Building2,
  Bus,
  Clapperboard,
  Ellipsis,
  Gift,
  GraduationCap,
  HeartPulse,
  Receipt,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  Utensils,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { EmptyState } from '@/components/PageState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMoney } from '@/lib/money'
import type { ExpenseBreakdownItem } from '@/types/dashboard'

const categoryIcons: Record<string, LucideIcon> = {
  utensils: Utensils,
  bus: Bus,
  receipt: Receipt,
  'shopping-bag': ShoppingBag,
  'heart-pulse': HeartPulse,
  'graduation-cap': GraduationCap,
  clapperboard: Clapperboard,
  sparkles: Sparkles,
  users: Users,
  ellipsis: Ellipsis,
  wallet: Wallet,
  briefcase: Briefcase,
  'building-2': Building2,
  banknote: Banknote,
  'trending-up': TrendingUp,
  gift: Gift,
}

const fallbackColors = ['#36B887', '#102B36', '#5B7178', '#8AA0A6', '#C24141']

type ExpenseBreakdownChartProps = {
  data: ExpenseBreakdownItem[]
}

export function ExpenseBreakdownChart({ data }: ExpenseBreakdownChartProps) {
  const chartData = data.map((item, index) => ({
    ...item,
    value: Number.parseFloat(item.amount),
    fill: item.color || fallbackColors[index % fallbackColors.length],
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Expense Breakdown</CardTitle>
        <CardDescription>Category totals and share of expenses for the selected period.</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyState
            title="No expenses in this period"
            description="Expense categories will appear here after you record spending."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90}>
                    {chartData.map((item) => (
                      <Cell key={item.category_id} fill={item.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(_value, _name, item) => {
                      const payload = item.payload as ExpenseBreakdownItem
                      return [`${formatMoney(payload.amount)} (${payload.percentage}%)`, payload.name]
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2">
              {data.map((item, index) => {
                const Icon = item.icon ? categoryIcons[item.icon] : undefined

                return (
                  <li key={item.category_id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: item.color || fallbackColors[index % fallbackColors.length] }}
                      />
                      {Icon ? <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" /> : null}
                      {item.name}
                    </span>
                    <span className="text-muted-foreground">
                      {formatMoney(item.amount)} · {item.percentage}%
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
