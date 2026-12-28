import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { listAccounts, listCategories, listTransactions } from '@/lib/finance-api'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { formatMoney, isCreditTransaction, transactionAmountClass, transactionLabel } from '@/lib/money'
import type { Account, Category, Transaction, TransactionFilters } from '@/types/finance'
import { EmptyState, ErrorState, LoadingState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const filters = useMemo<TransactionFilters>(() => {
    const typeParam = searchParams.get('type')
    const sortParam = searchParams.get('sort')

    return {
      type:
        typeParam === 'income' ||
        typeParam === 'expense' ||
        typeParam === 'transfer_in' ||
        typeParam === 'transfer_out'
          ? typeParam
          : '',
      account_id: searchParams.get('account_id') ?? '',
      category_id: searchParams.get('category_id') ?? '',
      date_from: searchParams.get('date_from') ?? '',
      date_to: searchParams.get('date_to') ?? '',
      search: searchParams.get('search') ?? '',
      sort: sortParam === 'asc' ? 'asc' : 'desc',
    }
  }, [searchParams])

  useEffect(() => {
    void Promise.all([listAccounts(true), listCategories(undefined, true)])
      .then(([accountData, categoryData]) => {
        setAccounts(accountData)
        setCategories(categoryData)
      })
      .catch(() => {
        // Filter dropdowns can stay empty if lookup data fails; the list request still reports errors.
      })
  }, [])

  useEffect(() => {
    setLoading(true)
    setError(null)

    listTransactions({ ...filters, page })
      .then((response) => {
        setTransactions(response.data)
        setLastPage(response.meta.last_page)
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load transactions.')))
      .finally(() => setLoading(false))
  }, [filters, page])

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams)
    if (value) {
      next.set(key, value)
    } else {
      next.delete(key)
    }
    setPage(1)
    setSearchParams(next)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand">Transactions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Record income and expenses, then filter by account, category, date, or description. Transfers appear here as ledger entries.
          </p>
        </div>
        <Button asChild>
          <Link to="/transactions/new">
            <Plus className="size-4" />
            New transaction
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label>Type</Label>
            <Select
              value={filters.type || 'all'}
              onValueChange={(value) => updateFilter('type', value === 'all' ? '' : value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
                <SelectItem value="transfer_out">Transfer out</SelectItem>
                <SelectItem value="transfer_in">Transfer in</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Account</Label>
            <Select
              value={filters.account_id || 'all'}
              onValueChange={(value) => updateFilter('account_id', value === 'all' ? '' : value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All accounts</SelectItem>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={String(account.id)}>
                    {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={filters.category_id || 'all'}
              onValueChange={(value) => updateFilter('category_id', value === 'all' ? '' : value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={String(category.id)}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="date_from">From</Label>
            <Input
              id="date_from"
              type="date"
              value={filters.date_from}
              onChange={(event) => updateFilter('date_from', event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date_to">To</Label>
            <Input
              id="date_to"
              type="date"
              value={filters.date_to}
              onChange={(event) => updateFilter('date_to', event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="search">Search</Label>
            <Input
              id="search"
              placeholder="Search descriptions"
              value={filters.search}
              onChange={(event) => updateFilter('search', event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Sort by date</Label>
            <Select value={filters.sort} onValueChange={(value) => updateFilter('sort', value)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Newest first</SelectItem>
                <SelectItem value="asc">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? <LoadingState title="Loading transactions" description="Fetching your latest activity." /> : null}
      {error ? <ErrorState title="Could not load transactions" description={error} /> : null}
      {!loading && !error && transactions.length === 0 ? (
        <EmptyState
          title="No transactions found"
          description="Create an income or expense transaction, or adjust the filters."
        />
      ) : null}

      <div className="space-y-3">
        {transactions.map((transaction) => (
          <Card key={transaction.id}>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-brand">
                    {transaction.description || transaction.category?.name || 'Transaction'}
                  </p>
                  <Badge variant={isCreditTransaction(transaction.type) ? 'success' : 'danger'}>
                    {transactionLabel(transaction.type)}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {transaction.transaction_date} · {transaction.account?.name} · {transaction.category?.name ?? 'Transfer'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className={`font-semibold ${transactionAmountClass(transaction.type)}`}>
                  {isCreditTransaction(transaction.type) ? '+' : '-'}
                  {formatMoney(transaction.amount, transaction.account?.currency ?? 'PHP')}
                </p>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/transactions/${transaction.id}`}>View</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {lastPage > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {lastPage}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= lastPage}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  )
}
