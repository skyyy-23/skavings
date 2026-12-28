import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { archiveAccount, getAccount } from '@/lib/finance-api'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { accountTypeLabel, formatMoney } from '@/lib/money'
import type { Account } from '@/types/finance'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function AccountDetailPage() {
  const { id } = useParams()
  const [account, setAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [archiving, setArchiving] = useState(false)

  useEffect(() => {
    if (!id) {
      return
    }

    getAccount(Number(id))
      .then(setAccount)
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load this account.')))
      .finally(() => setLoading(false))
  }, [id])

  const handleArchive = async () => {
    if (!account) {
      return
    }

    setArchiving(true)

    try {
      setAccount(await archiveAccount(account.id))
      setConfirmOpen(false)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to archive this account.'))
    } finally {
      setArchiving(false)
    }
  }

  if (loading) {
    return <LoadingState title="Loading account" description="Fetching account details." />
  }

  if (error || !account) {
    return <ErrorState title="Account unavailable" description={error ?? 'Account not found.'} />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-brand">{account.name}</h1>
            <Badge variant={account.is_active ? 'success' : 'danger'}>
              {account.is_active ? 'Active' : 'Archived'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{accountTypeLabel(account.type)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to={`/accounts/${account.id}/edit`}>Edit</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/transactions?account_id=${account.id}`}>View transactions</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/transfers?from_account_id=${account.id}`}>View transfers</Link>
          </Button>
          {account.is_active ? (
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Archive
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Current balance</CardDescription>
            <CardTitle className="text-2xl">{formatMoney(account.current_balance, account.currency)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Opening balance</CardDescription>
            <CardTitle className="text-2xl">{formatMoney(account.opening_balance, account.currency)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Currency</CardDescription>
            <CardTitle className="text-2xl">{account.currency}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {account.description || 'No description provided.'}
          </p>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Archive this account?"
        description="Archived accounts stay available for history, but they cannot receive new transactions."
        confirmLabel="Archive account"
        confirming={archiving}
        onConfirm={() => void handleArchive()}
        onOpenChange={setConfirmOpen}
      />
    </div>
  )
}
