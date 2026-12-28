import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { getTransferSummary, listAccounts, listTransfers } from '@/lib/finance-api'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { formatDate, formatMoney } from '@/lib/money'
import type { Account, Transfer, TransferFilters, TransferSummary } from '@/types/finance'
import { EmptyState, ErrorState, LoadingState } from '@/components/PageState'
import { SummaryCard } from '@/components/dashboard/SummaryCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const emptySummary: TransferSummary = {
  total_transfers: 0,
  total_amount_transferred: '0.00',
  recent_transfers: 0,
  reversed_transfers: 0,
}

export function TransfersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [summary, setSummary] = useState<TransferSummary>(emptySummary)
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const filters = useMemo<TransferFilters>(() => {
    const status = searchParams.get('status')

    return {
      from_account_id: searchParams.get('from_account_id') ?? '',
      to_account_id: searchParams.get('to_account_id') ?? '',
      start_date: searchParams.get('start_date') ?? '',
      end_date: searchParams.get('end_date') ?? '',
      status: status === 'completed' || status === 'reversed' ? status : '',
      search: searchParams.get('search') ?? '',
    }
  }, [searchParams])

  useEffect(() => {
    void listAccounts(true)
      .then(setAccounts)
      .catch(() => {
        // Account filters stay empty if the lookup fails. The transfer list still reports its own error.
      })
  }, [])

  useEffect(() => {
    setLoading(true)
    setError(null)

    Promise.all([listTransfers({ ...filters, page }), getTransferSummary()])
      .then(([response, summaryData]) => {
        setTransfers(response.data)
        setLastPage(response.meta.last_page)
        setSummary(summaryData)
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load transfers.')))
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
          <h1 className="text-2xl font-semibold tracking-tight text-brand">Transfers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Move money between your own accounts. Transfers are not income, expenses, or budget spending.
          </p>
        </div>
        <Button asChild>
          <Link to="/transfers/new">
            <Plus className="size-4" />
            New transfer
          </Link>
        </Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Total Transfers</CardDescription>
            <CardTitle className="text-2xl">{summary.total_transfers}</CardTitle>
            <p className="text-xs text-muted-foreground">Each movement counted once</p>
          </CardHeader>
        </Card>
        <SummaryCard
          label="Total Amount Transferred"
          amount={summary.total_amount_transferred}
          hint="Completed transfers only"
          amountClassName="text-brand-accent"
        />
        <Card>
          <CardHeader>
            <CardDescription>Recent Transfers</CardDescription>
            <CardTitle className="text-2xl">{summary.recent_transfers}</CardTitle>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Reversed Transfers</CardDescription>
            <CardTitle className="text-2xl">{summary.reversed_transfers}</CardTitle>
            <p className="text-xs text-muted-foreground">Kept in the audit trail</p>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Search by reference or description, or narrow by account, date, and status.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="from_account_id">From account</Label>
            <select
              id="from_account_id"
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={filters.from_account_id}
              onChange={(event) => updateFilter('from_account_id', event.target.value)}
            >
              <option value="">All source accounts</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="to_account_id">To account</Label>
            <select
              id="to_account_id"
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={filters.to_account_id}
              onChange={(event) => updateFilter('to_account_id', event.target.value)}
            >
              <option value="">All destination accounts</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <select
              id="status"
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              value={filters.status}
              onChange={(event) => updateFilter('status', event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="completed">Completed</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="start_date">From</Label>
            <Input
              id="start_date"
              type="date"
              value={filters.start_date}
              onChange={(event) => updateFilter('start_date', event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="end_date">To</Label>
            <Input
              id="end_date"
              type="date"
              value={filters.end_date}
              onChange={(event) => updateFilter('end_date', event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="search">Search</Label>
            <Input
              id="search"
              placeholder="Reference or description"
              value={filters.search}
              onChange={(event) => updateFilter('search', event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {loading ? <LoadingState title="Loading transfers" description="Fetching transfer history and balances." /> : null}
      {error ? <ErrorState title="Could not load transfers" description={error} /> : null}
      {!loading && !error && transfers.length === 0 ? (
        <EmptyState
          title="No transfers found"
          description="Create a transfer between your accounts, or adjust the filters."
        />
      ) : null}

      <div className="space-y-3">
        {transfers.map((transfer) => (
          <Card key={transfer.id}>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-brand">{transfer.reference_number}</p>
                  <Badge variant={transfer.status === 'completed' ? 'success' : 'outline'}>
                    {transfer.status === 'completed' ? 'Completed' : 'Reversed'}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {transfer.from_account?.name ?? 'Source'} to {transfer.to_account?.name ?? 'Destination'}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDate(transfer.transfer_date)}
                  {transfer.description ? ` · ${transfer.description}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-semibold text-brand">
                  {formatMoney(transfer.amount, transfer.from_account?.currency ?? 'PHP')}
                </p>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/transfers/${transfer.id}`}>Details</Link>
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
          <Button variant="outline" size="sm" disabled={page >= lastPage} onClick={() => setPage((value) => value + 1)}>
            Next
          </Button>
        </div>
      ) : null}
    </div>
  )
}
