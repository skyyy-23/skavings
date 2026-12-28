import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteTransaction, getTransaction } from '@/lib/finance-api'
import { getApiErrorMessage } from '@/lib/auth-errors'
import { formatMoney, isCreditTransaction, transactionAmountClass, transactionLabel } from '@/lib/money'
import type { Transaction } from '@/types/finance'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState, LoadingState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function TransactionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [transaction, setTransaction] = useState<Transaction | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!id) {
      return
    }

    getTransaction(Number(id))
      .then(setTransaction)
      .catch((err) => setError(getApiErrorMessage(err, 'Unable to load this transaction.')))
      .finally(() => setLoading(false))
  }, [id])

  const handleDelete = async () => {
    if (!transaction) {
      return
    }

    setDeleting(true)

    try {
      await deleteTransaction(transaction.id)
      navigate('/transactions', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete this transaction.'))
      setConfirmOpen(false)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <LoadingState title="Loading transaction" description="Fetching transaction details." />
  }

  if (error || !transaction) {
    return <ErrorState title="Transaction unavailable" description={error ?? 'Transaction not found.'} />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-brand">
              {transaction.description || 'Transaction'}
            </h1>
            <Badge variant={isCreditTransaction(transaction.type) ? 'success' : 'danger'}>
              {transactionLabel(transaction.type)}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{transaction.transaction_date}</p>
        </div>
        <div className="flex gap-2">
          {transaction.transfer_id ? (
            <Button variant="outline" asChild>
              <Link to={`/transfers/${transaction.transfer_id}`}>View transfer</Link>
            </Button>
          ) : (
            <>
              <Button variant="outline" asChild>
                <Link to={`/transactions/${transaction.id}/edit`}>Edit</Link>
              </Button>
              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Amount</CardDescription>
            <CardTitle className={`text-2xl ${transactionAmountClass(transaction.type)}`}>
              {formatMoney(transaction.amount, transaction.account?.currency ?? 'PHP')}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Account</CardDescription>
            <CardTitle>{transaction.account?.name ?? 'Unknown account'}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Category</CardDescription>
            <CardTitle>{transaction.category?.name ?? (transaction.transfer_id ? 'Transfer' : 'Unknown category')}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {transaction.description || 'No description provided.'}
          </p>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this transaction?"
        description="This permanently removes the transaction and recalculates the account balance."
        confirmLabel="Delete transaction"
        confirming={deleting}
        onConfirm={() => void handleDelete()}
        onOpenChange={setConfirmOpen}
      />
    </div>
  )
}
