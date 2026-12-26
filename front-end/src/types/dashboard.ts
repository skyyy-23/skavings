import type { Account, Transaction } from '@/types/finance'

export type DashboardPeriodPreset =
  | 'this_month'
  | 'last_month'
  | 'last_30_days'
  | 'this_year'
  | 'custom'

export type DashboardPeriod = {
  preset: DashboardPeriodPreset
  from: string
  to: string
  timezone: string
  granularity: 'day' | 'month'
}

export type TrendPoint = {
  label: string
  income: string
  expenses: string
}

export type ExpenseBreakdownItem = {
  category_id: number
  name: string
  icon: string | null
  color: string | null
  amount: string
  percentage: string
}

export type DashboardOverview = {
  total_balance: string
  total_income: string
  total_expenses: string
  net_cash_flow: string
  period: DashboardPeriod
  income_expense_trend: TrendPoint[]
  expense_breakdown: ExpenseBreakdownItem[]
  accounts: Account[]
  recent_transactions: Transaction[]
}

export type DashboardQuery = {
  period: DashboardPeriodPreset
  from?: string
  to?: string
}
