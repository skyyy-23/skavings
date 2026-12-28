import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getTransfer, reverseTransfer } from '@/lib/finance-api'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { formatDate, formatMoney, transactionAmountClass, transactionLabel } from '@/lib/money'
import type { Transfer } from '@/types/finance'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function TransferDetailPage() {
  const { id } = useParams()
  const [transfer, setTransfer] = useState<Transfer | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [reversing, setReversing] = useState(false)

  useEffect(() => {
    if (!id) {
      return
    }

    getTransfer(Number(id))
      .then(setTransfer)
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load this transfer.')))
      .finally(() => setLoading(false))
  }, [id])

  const handleReverse = async () => {
    if (!transfer) {
      return
    }

    setReversing(true)
    setError(null)

    try {
      setTransfer(await reverseTransfer(transfer.id))
      setSuccess('Transfer reversed. Account balances and any linked savings contribution were updated.')
      setConfirmOpen(false)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to reverse this transfer.'))
      setConfirmOpen(false)
    } finally {
      setReversing(false)
    }
  }

  if (loading) {
    return <LoadingState title="Loading transfer" description="Fetching transfer details and ledger entries." />
  }

  if (error && !transfer) {
    return <ErrorState title="Transfer unavailable" description={error} />
  }

  if (!transfer) {
    return <ErrorState title="Transfer unavailable" description="This transfer could not be found." />
  }

  const currency = transfer.from_account?.currency ?? 'PHP'

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-brand">{transfer.reference_number}</h1>
            <Badge variant={transfer.status === 'completed' ? 'success' : 'outline'}>
              {transfer.status === 'completed' ? 'Completed' : 'Reversed'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{formatDate(transfer.transfer_date)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/transfers">Back to transfers</Link>
          </Button>
          {transfer.status === 'completed' ? (
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Reverse transfer
            </Button>
          ) : null}
        </div>
      </div>

      {success ? <p className="text-sm text-brand-accent">{success}</p> : null}
      {error ? <ErrorState title="Something went wrong" description={error} /> : null}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Amount</CardDescription>
            <CardTitle className="text-2xl text-brand">{formatMoney(transfer.amount, currency)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>From</CardDescription>
            <CardTitle>{transfer.from_account?.name ?? 'Source account'}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>To</CardDescription>
            <CardTitle>{transfer.to_account?.name ?? 'Destination account'}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>Description: {transfer.description || 'No description provided.'}</p>
          <p>
            Savings goal:{' '}
            {transfer.savings_goal ? (
              <Link className="text-brand underline-offset-4 hover:underline" to={`/savings/${transfer.savings_goal.id}`}>
                {transfer.savings_goal.name}
              </Link>
            ) : (
              'None'
            )}
          </p>
          <p>Reversed: {transfer.reversed_at ? formatDate(transfer.reversed_at.slice(0, 10)) : 'Not reversed'}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ledger entries</CardTitle>
          <CardDescription>Both sides of the transfer stay linked to this record.</CardDescription>
        </CardHeader>
        <CardContent>
          {(transfer.ledger_entries ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No ledger entries were recorded.</p>
          ) : (
            <ul className="space-y-3">
              {(transfer.ledger_entries ?? []).map((entry) => (
                <li key={entry.id} className="flex flex-col gap-1 rounded-lg border border-border px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-brand">{entry.account?.name ?? 'Account'}</p>
                    <p className="text-xs text-muted-foreground">
                      {transactionLabel(entry.type)}
                      {entry.is_reversal ? ' · Reversal' : ''} · {formatDate(entry.transaction_date)}
                    </p>
                  </div>
                  <p className={`font-semibold ${transactionAmountClass(entry.type)}`}>
                    {entry.type === 'transfer_in' ? '+' : '-'}
                    {formatMoney(entry.amount, entry.account?.currency ?? currency)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Reverse this transfer?"
        description="This records compensating ledger entries and restores the original balances if the destination still has the funds."
        confirmLabel="Reverse transfer"
        confirming={reversing}
        onConfirm={() => void handleReverse()}
        onOpenChange={setConfirmOpen}
      />
    </div>
  )
}
