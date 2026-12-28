import { api, ensureCsrfCookie } from '@/lib/api'
import type { DashboardOverview, DashboardQuery } from '@/types/dashboard'
import type {
  Account,
  AccountPayload,
  Budget,
  BudgetOverview,
  BudgetPayload,
  BudgetQuery,
  Category,
  SavingsContribution,
  SavingsContributionPayload,
  SavingsGoal,
  SavingsGoalPayload,
  CategoryPayload,
  CategoryType,
  PaginatedResponse,
  Transaction,
  TransactionFilters,
  TransactionPayload,
  Transfer,
  TransferFilters,
  TransferPayload,
  TransferSummary,
} from '@/types/finance'

export async function listAccounts(includeArchived = false): Promise<Account[]> {
  const response = await api.get<{ data: Account[] }>('/accounts', {
    params: includeArchived ? { include_archived: 1 } : undefined,
  })

  return response.data.data
}

export async function getAccount(id: number): Promise<Account> {
  const response = await api.get<{ data: Account }>(`/accounts/${id}`)
  return response.data.data
}

export async function createAccount(payload: AccountPayload): Promise<Account> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: Account }>('/accounts', payload)
  return response.data.data
}

export async function updateAccount(id: number, payload: Partial<AccountPayload>): Promise<Account> {
  await ensureCsrfCookie()
  const response = await api.put<{ data: Account }>(`/accounts/${id}`, payload)
  return response.data.data
}

export async function archiveAccount(id: number): Promise<Account> {
  await ensureCsrfCookie()
  const response = await api.patch<{ data: Account }>(`/accounts/${id}/archive`)
  return response.data.data
}

export async function listCategories(
  type?: CategoryType,
  includeArchived = false,
): Promise<Category[]> {
  const response = await api.get<{ data: Category[] }>('/categories', {
    params: {
      ...(type ? { type } : {}),
      ...(includeArchived ? { include_archived: 1 } : {}),
    },
  })

  return response.data.data
}

export async function createCategory(payload: CategoryPayload): Promise<Category> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: Category }>('/categories', payload)
  return response.data.data
}

export async function updateCategory(
  id: number,
  payload: Partial<Omit<CategoryPayload, 'type'>>,
): Promise<Category> {
  await ensureCsrfCookie()
  const response = await api.put<{ data: Category }>(`/categories/${id}`, payload)
  return response.data.data
}

export async function archiveCategory(id: number): Promise<Category> {
  await ensureCsrfCookie()
  const response = await api.patch<{ data: Category }>(`/categories/${id}/archive`)
  return response.data.data
}

export async function listTransactions(
  filters: TransactionFilters = {},
): Promise<PaginatedResponse<Transaction>> {
  const response = await api.get<PaginatedResponse<Transaction>>('/transactions', {
    params: {
      type: filters.type || undefined,
      account_id: filters.account_id || undefined,
      category_id: filters.category_id || undefined,
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
      search: filters.search || undefined,
      sort: filters.sort ?? 'desc',
      page: filters.page ?? 1,
    },
  })

  return response.data
}

export async function getTransaction(id: number): Promise<Transaction> {
  const response = await api.get<{ data: Transaction }>(`/transactions/${id}`)
  return response.data.data
}

export async function createTransaction(payload: TransactionPayload): Promise<Transaction> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: Transaction }>('/transactions', payload)
  return response.data.data
}

export async function updateTransaction(
  id: number,
  payload: Partial<TransactionPayload>,
): Promise<Transaction> {
  await ensureCsrfCookie()
  const response = await api.put<{ data: Transaction }>(`/transactions/${id}`, payload)
  return response.data.data
}

export async function deleteTransaction(id: number): Promise<void> {
  await ensureCsrfCookie()
  await api.delete(`/transactions/${id}`)
}

export async function getDashboardOverview(query: DashboardQuery): Promise<DashboardOverview> {
  const response = await api.get<{ data: DashboardOverview }>('/dashboard/overview', {
    params: {
      period: query.period,
      from: query.period === 'custom' ? query.from : undefined,
      to: query.period === 'custom' ? query.to : undefined,
    },
  })

  return response.data.data
}

export async function listBudgets(query: BudgetQuery = {}): Promise<Budget[]> {
  const response = await api.get<{ data: Budget[] }>('/budgets', {
    params: {
      month: query.month,
      year: query.year,
    },
  })

  return response.data.data
}

export async function getBudgetOverview(query: BudgetQuery = {}): Promise<BudgetOverview> {
  const response = await api.get<{ data: BudgetOverview }>('/budgets/overview', {
    params: {
      month: query.month,
      year: query.year,
    },
  })

  return response.data.data
}

export async function createBudget(payload: BudgetPayload): Promise<Budget> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: Budget }>('/budgets', payload)
  return response.data.data
}

export async function updateBudget(id: number, payload: Partial<BudgetPayload>): Promise<Budget> {
  await ensureCsrfCookie()
  const response = await api.put<{ data: Budget }>(`/budgets/${id}`, payload)
  return response.data.data
}

export async function deleteBudget(id: number): Promise<void> {
  await ensureCsrfCookie()
  await api.delete(`/budgets/${id}`)
}

export async function listSavingsGoals(): Promise<SavingsGoal[]> {
  const response = await api.get<{ data: SavingsGoal[] }>('/savings-goals')
  return response.data.data
}

export async function getSavingsGoal(id: number): Promise<SavingsGoal> {
  const response = await api.get<{ data: SavingsGoal }>(`/savings-goals/${id}`)
  return response.data.data
}

export async function createSavingsGoal(payload: SavingsGoalPayload): Promise<SavingsGoal> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: SavingsGoal }>('/savings-goals', payload)
  return response.data.data
}

export async function updateSavingsGoal(id: number, payload: SavingsGoalPayload): Promise<SavingsGoal> {
  await ensureCsrfCookie()
  const response = await api.put<{ data: SavingsGoal }>(`/savings-goals/${id}`, payload)
  return response.data.data
}

export async function deleteSavingsGoal(id: number): Promise<void> {
  await ensureCsrfCookie()
  await api.delete(`/savings-goals/${id}`)
}

export async function reopenSavingsGoal(id: number): Promise<SavingsGoal> {
  await ensureCsrfCookie()
  const response = await api.patch<{ data: SavingsGoal }>(`/savings-goals/${id}/reopen`)
  return response.data.data
}

export async function addSavingsContribution(
  goalId: number,
  payload: SavingsContributionPayload,
): Promise<{ contribution: SavingsContribution; goal: SavingsGoal }> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: SavingsContribution; goal: SavingsGoal }>(
    `/savings-goals/${goalId}/contributions`,
    payload,
  )

  return {
    contribution: response.data.data,
    goal: response.data.goal,
  }
}

export async function listTransfers(filters: TransferFilters = {}): Promise<PaginatedResponse<Transfer>> {
  const response = await api.get<PaginatedResponse<Transfer>>('/transfers', {
    params: {
      from_account_id: filters.from_account_id || undefined,
      to_account_id: filters.to_account_id || undefined,
      start_date: filters.start_date || undefined,
      end_date: filters.end_date || undefined,
      status: filters.status || undefined,
      search: filters.search || undefined,
      page: filters.page ?? 1,
    },
  })

  return response.data
}

export async function getTransferSummary(): Promise<TransferSummary> {
  const response = await api.get<{ data: TransferSummary }>('/transfers/summary')
  return response.data.data
}

export async function getTransfer(id: number): Promise<Transfer> {
  const response = await api.get<{ data: Transfer }>(`/transfers/${id}`)
  return response.data.data
}

export async function createTransfer(payload: TransferPayload): Promise<Transfer> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: Transfer }>('/transfers', payload)
  return response.data.data
}

export async function reverseTransfer(id: number): Promise<Transfer> {
  await ensureCsrfCookie()
  const response = await api.post<{ data: Transfer }>(`/transfers/${id}/reverse`)
  return response.data.data
}

export async function deleteSavingsContribution(goalId: number, contributionId: number): Promise<SavingsGoal> {
  await ensureCsrfCookie()
  const response = await api.delete<{ goal: SavingsGoal }>(
    `/savings-goals/${goalId}/contributions/${contributionId}`,
  )

  return response.data.goal
}
