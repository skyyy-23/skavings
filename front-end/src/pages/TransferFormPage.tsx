import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createTransfer, listAccounts, listSavingsGoals } from '@/lib/finance-api'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/auth-errors'
import { transferSchema, type TransferFormValues } from '@/lib/finance-schemas'
import { formatDate, formatMoney } from '@/lib/money'
import type { Account, SavingsGoal } from '@/types/finance'
import { ErrorState, LoadingState } from '@/components/PageState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

function todayInManila(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date())
}

export function TransferFormPage() {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TransferFormValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      from_account_id: '',
      to_account_id: '',
      amount: '',
      transfer_date: todayInManila(),
      description: '',
      savings_goal_id: '',
    },
  })

  const values = useWatch({ control })
  const activeAccounts = accounts.filter((account) => account.is_active)
  const source = activeAccounts.find((account) => String(account.id) === values.from_account_id)
  const destination = activeAccounts.find((account) => String(account.id) === values.to_account_id)
  const selectedGoal = goals.find((goal) => String(goal.id) === values.savings_goal_id)
  const availableGoals = useMemo(
    () => goals.filter((goal) => goal.status === 'active' && goal.remaining_amount !== '0.00'),
    [goals],
  )

  useEffect(() => {
    Promise.all([listAccounts(), listSavingsGoals()])
      .then(([accountData, goalData]) => {
        setAccounts(accountData)
        setGoals(goalData)
      })
      .catch((err) => setLoadError(getApiErrorMessage(err, 'Unable to load transfer form.')))
      .finally(() => setLoading(false))
  }, [])

  const onReview = handleSubmit((formValues) => {
    if (source && Number.parseFloat(formValues.amount) > Number.parseFloat(source.current_balance)) {
      setError('amount', { message: 'Amount is higher than the available source balance.' })
      return
    }

    setFormError(null)
    setIdempotencyKey((current) => current ?? crypto.randomUUID())
    setReviewing(true)
  })

  const submitTransfer = async () => {
    if (!values.from_account_id || !values.to_account_id || !values.amount || !values.transfer_date || !idempotencyKey) {
      return
    }

    setFormError(null)
    setSubmitting(true)

    try {
      const transfer = await createTransfer({
        from_account_id: Number(values.from_account_id),
        to_account_id: Number(values.to_account_id),
        amount: values.amount,
        transfer_date: values.transfer_date,
        description: values.description || null,
        savings_goal_id: values.savings_goal_id ? Number(values.savings_goal_id) : null,
        idempotency_key: idempotencyKey,
      })
      navigate(`/transfers/${transfer.id}`, { replace: true })
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err)
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (
          field === 'from_account_id' ||
          field === 'to_account_id' ||
          field === 'amount' ||
          field === 'transfer_date' ||
          field === 'description' ||
          field === 'savings_goal_id'
        ) {
          setError(field, { message })
        }
      })
      setFormError(getApiErrorMessage(err, 'Unable to complete this transfer.'))
      setReviewing(false)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingState title="Loading transfer form" description="Fetching accounts and savings goals." />
  }

  if (loadError) {
    return <ErrorState title="Transfer form unavailable" description={loadError} />
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-brand">New transfer</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Move money between your own accounts. Nothing is sent to an external bank or wallet.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Transfer details</CardTitle>
          <CardDescription>The source account must have enough available balance.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={onReview} noValidate>
            <div className="space-y-2">
              <Label htmlFor="from_account_id">From account</Label>
              <select
                id="from_account_id"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                {...register('from_account_id')}
              >
                <option value="">Select a source account</option>
                {activeAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} · {formatMoney(account.current_balance, account.currency)}
                  </option>
                ))}
              </select>
              {source ? (
                <p className="text-xs text-muted-foreground">
                  Available balance: {formatMoney(source.current_balance, source.currency)}
                </p>
              ) : null}
              {errors.from_account_id ? <p className="text-sm text-destructive">{errors.from_account_id.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="to_account_id">To account</Label>
              <select
                id="to_account_id"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                {...register('to_account_id')}
              >
                <option value="">Select a destination account</option>
                {activeAccounts.map((account) => (
                  <option key={account.id} value={account.id} disabled={String(account.id) === values.from_account_id}>
                    {account.name} · {account.currency}
                  </option>
                ))}
              </select>
              {destination ? (
                <p className="text-xs text-muted-foreground">
                  {destination.name} currently holds {formatMoney(destination.current_balance, destination.currency)}.
                </p>
              ) : null}
              {errors.to_account_id ? <p className="text-sm text-destructive">{errors.to_account_id.message}</p> : null}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="amount">Transfer amount</Label>
                <Input id="amount" inputMode="decimal" className="text-brand-accent" {...register('amount')} />
                {errors.amount ? <p className="text-sm text-destructive">{errors.amount.message}</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="transfer_date">Transfer date</Label>
                <Input id="transfer_date" type="date" {...register('transfer_date')} />
                {errors.transfer_date ? <p className="text-sm text-destructive">{errors.transfer_date.message}</p> : null}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" {...register('description')} />
              {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="savings_goal_id">Savings goal</Label>
              <select
                id="savings_goal_id"
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
                {...register('savings_goal_id')}
              >
                <option value="">No savings goal</option>
                {availableGoals.map((goal) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.name} · {formatMoney(goal.remaining_amount)} remaining
                  </option>
                ))}
              </select>
              {errors.savings_goal_id ? <p className="text-sm text-destructive">{errors.savings_goal_id.message}</p> : null}
            </div>
            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
            <div className="flex gap-2">
              <Button type="submit">Review transfer</Button>
              <Button type="button" variant="outline" asChild>
                <Link to="/transfers">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {reviewing ? (
        <Card>
          <CardHeader>
            <CardTitle>Confirm transfer</CardTitle>
            <CardDescription>The transfer is created only after you confirm.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>From: {source?.name ?? 'Source account'}</p>
            <p>To: {destination?.name ?? 'Destination account'}</p>
            <p>Amount: {formatMoney(values.amount || '0.00', source?.currency ?? 'PHP')}</p>
            <p>Date: {formatDate(values.transfer_date || null)}</p>
            <p>Description: {values.description || 'None'}</p>
            <p>Savings goal: {selectedGoal?.name ?? 'None'}</p>
            {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
            <div className="flex gap-2">
              <Button type="button" disabled={submitting} onClick={() => void submitTransfer()}>
                {submitting ? 'Transferring...' : 'Confirm transfer'}
              </Button>
              <Button type="button" variant="outline" disabled={submitting} onClick={() => setReviewing(false)}>
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
