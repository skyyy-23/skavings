export type AccountType = 'cash' | 'bank' | 'ewallet' | 'other'
export type CategoryType = 'income' | 'expense'
export type TransactionType = 'income' | 'expense'

export type Account = {
  id: number
  name: string
  type: AccountType
  opening_balance: string
  current_balance: string
  currency: string
  description: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type Category = {
  id: number
  name: string
  type: CategoryType
  icon: string | null
  color: string | null
  is_active: boolean
  is_system: boolean
  created_at: string
  updated_at: string
}

export type Transaction = {
  id: number
  account_id: number
  category_id: number
  type: TransactionType
  amount: string
  description: string | null
  transaction_date: string
  account?: {
    id: number
    name: string
    type: AccountType
    currency: string
    is_active: boolean
  }
  category?: {
    id: number
    name: string
    type: CategoryType
    icon: string | null
    color: string | null
    is_active: boolean
    is_system: boolean
  }
  created_at: string
  updated_at: string
}

export type PaginatedResponse<T> = {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export type AccountPayload = {
  name: string
  type: AccountType
  opening_balance: string
  currency?: string
  description?: string | null
}

export type CategoryPayload = {
  name: string
  type: CategoryType
  icon?: string | null
  color?: string | null
}

export type TransactionPayload = {
  account_id: number
  category_id: number
  type: TransactionType
  amount: string
  description?: string | null
  transaction_date: string
}

export type TransactionFilters = {
  type?: TransactionType | ''
  account_id?: string
  category_id?: string
  date_from?: string
  date_to?: string
  search?: string
  sort?: 'asc' | 'desc'
  page?: number
}

export type BudgetStatus = 'normal' | 'warning' | 'over_budget'

export type Budget = {
  id: number
  category_id: number
  amount: string
  month: number
  year: number
  spent: string
  remaining: string
  percentage_used: string
  status: BudgetStatus
  category?: {
    id: number
    name: string
    type: CategoryType
    icon: string | null
    color: string | null
    is_active: boolean
    is_system: boolean
  }
  created_at: string
  updated_at: string
}

export type BudgetOverview = {
  month: number
  year: number
  timezone: string
  total_budget: string
  total_spent: string
  total_remaining: string
  categories_over_budget: number
  percentage_used: string
  budgets: Budget[]
}

export type BudgetPayload = {
  category_id: number
  amount: string
  month: number
  year: number
}

export type BudgetQuery = {
  month?: number
  year?: number
}

export type SavingsGoalStatus = 'active' | 'completed'

export type SavingsContribution = {
  id: number
  savings_goal_id: number
  amount: string
  contribution_date: string
  note: string | null
  created_at: string
  updated_at: string
}

export type SavingsGoal = {
  id: number
  name: string
  description: string | null
  target_amount: string
  current_amount: string
  remaining_amount: string
  progress_percentage: string
  target_date: string | null
  status: SavingsGoalStatus
  contributions?: SavingsContribution[]
  created_at: string
  updated_at: string
}

export type SavingsGoalPayload = {
  name: string
  description?: string | null
  target_amount: string
  target_date?: string | null
}

export type SavingsContributionPayload = {
  amount: string
  contribution_date: string
  note?: string | null
}
