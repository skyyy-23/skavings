import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { archiveAccount, listAccounts } from '@/lib/finance-api'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { accountTypeLabel, formatMoney } from '@/lib/money'
import type { Account } from '@/types/finance'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [includeArchived, setIncludeArchived] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pendingArchive, setPendingArchive] = useState<Account | null>(null)
  const [archiving, setArchiving] = useState(false)

  const loadAccounts = async (archived = includeArchived) => {
    setLoading(true)
    setError(null)

    try {
      setAccounts(await listAccounts(archived))
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load accounts.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAccounts(includeArchived)
  }, [includeArchived])

  const handleArchive = async () => {
    if (!pendingArchive) {
      return
    }

    setArchiving(true)

    try {
      await archiveAccount(pendingArchive.id)
      setSuccess(`${pendingArchive.name} was archived.`)
      setPendingArchive(null)
      await loadAccounts()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to archive this account.'))
    } finally {
      setArchiving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand">Accounts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track cash, bank, and e-wallet balances. Current balance is calculated automatically.
          </p>
        </div>
        <Button asChild>
          <Link to="/accounts/new">
            <Plus className="size-4" />
            New account
          </Link>
        </Button>
      </div>

      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input
          type="checkbox"
          checked={includeArchived}
          onChange={(event) => setIncludeArchived(event.target.checked)}
        />
        Show archived accounts
      </label>

      {success ? <p className="text-sm text-brand-accent">{success}</p> : null}
      {loading ? <LoadingState title="Loading accounts" description="Fetching your latest balances." /> : null}
      {error ? <ErrorState title="Could not load accounts" description={error} /> : null}
      {!loading && !error && accounts.length === 0 ? (
        <EmptyState
          title="No accounts yet"
          description="Create a cash, bank, or e-wallet account to start recording transactions."
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {accounts.map((account) => (
          <Card key={account.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{account.name}</CardTitle>
                  <CardDescription>{accountTypeLabel(account.type)}</CardDescription>
                </div>
                <Badge variant={account.is_active ? 'secondary' : 'outline'}>
                  {account.is_active ? 'Active' : 'Archived'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Current balance</p>
                <p className="mt-1 text-2xl font-semibold text-brand">
                  {formatMoney(account.current_balance, account.currency)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/accounts/${account.id}`}>View</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/accounts/${account.id}/edit`}>Edit</Link>
                </Button>
                {account.is_active ? (
                  <Button variant="destructive" size="sm" onClick={() => setPendingArchive(account)}>
                    Archive
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={pendingArchive !== null}
        title="Archive this account?"
        description="Archived accounts stay available for history, but they cannot receive new transactions."
        confirmLabel="Archive account"
        confirming={archiving}
        onConfirm={() => void handleArchive()}
        onOpenChange={(open) => {
          if (!open) {
            setPendingArchive(null)
          }
        }}
      />
    </div>
  )
}
