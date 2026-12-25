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
