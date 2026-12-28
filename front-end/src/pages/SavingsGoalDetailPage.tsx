import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  addSavingsContribution,
  deleteSavingsContribution,
  deleteSavingsGoal,
  getSavingsGoal,
  reopenSavingsGoal,
} from '@/lib/finance-api'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/auth-errors'
import { savingsContributionSchema, type SavingsContributionFormValues } from '@/lib/finance-schemas'
import { formatDate, formatMoney } from '@/lib/money'
import type { SavingsContribution, SavingsGoal } from '@/types/finance'
import { SavingsProgress } from '@/components/savings/SavingsProgress'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function SavingsGoalDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [goal, setGoal] = useState<SavingsGoal | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pendingDeleteGoal, setPendingDeleteGoal] = useState(false)
  const [pendingDeleteContribution, setPendingDeleteContribution] = useState<SavingsContribution | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [reopening, setReopening] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<SavingsContributionFormValues>({
    resolver: zodResolver(savingsContributionSchema),
    defaultValues: {
      amount: '',
      contribution_date: '',
      note: '',
    },
  })

  const loadGoal = async () => {
    if (!id) {
      return
    }

    setLoading(true)
    setError(null)

    try {
      setGoal(await getSavingsGoal(Number(id)))
      reset((current) => ({
        ...current,
        contribution_date:
          current.contribution_date ||
          new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()),
      }))
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load this savings goal.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadGoal()
  }, [id])

  const onSubmit = handleSubmit(async (values) => {
    if (!goal) {
      return
    }

    setSuccess(null)
    setFormError(null)

    try {
      const result = await addSavingsContribution(goal.id, {
        amount: values.amount,
        contribution_date: values.contribution_date,
        note: values.note || null,
      })
      setGoal(await getSavingsGoal(goal.id))
      setSuccess(
        result.goal.status === 'completed'
          ? 'Contribution added. This goal is now completed.'
          : 'Contribution added.',
      )
      reset({ amount: '', contribution_date: values.contribution_date, note: '' })
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err)
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'amount' || field === 'contribution_date' || field === 'note') {
          setFieldError(field, { message })
        }
      })
      setFormError(getApiErrorMessage(err, 'Unable to add this contribution.'))
    }
  })

  const handleDeleteGoal = async () => {
    if (!goal) {
      return
    }

    setDeleting(true)

    try {
      await deleteSavingsGoal(goal.id)
      navigate('/savings', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete this savings goal.'))
      setPendingDeleteGoal(false)
    } finally {
      setDeleting(false)
    }
  }

  const handleDeleteContribution = async () => {
    if (!goal || !pendingDeleteContribution) {
      return
    }

    setDeleting(true)

    try {
      await deleteSavingsContribution(goal.id, pendingDeleteContribution.id)
      setPendingDeleteContribution(null)
      setSuccess('Contribution deleted.')
      setGoal(await getSavingsGoal(goal.id))
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete this contribution.'))
    } finally {
      setDeleting(false)
    }
  }

  const handleReopen = async () => {
    if (!goal) {
      return
    }

    setReopening(true)

    try {
      setGoal(await reopenSavingsGoal(goal.id))
      setSuccess('Goal reopened.')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to reopen this goal.'))
    } finally {
      setReopening(false)
    }
  }

  if (loading) {
    return <LoadingState title="Loading savings goal" description="Fetching goal details and contribution history." />
  }

  if (error && !goal) {
    return <ErrorState title="Savings goal unavailable" description={error} />
  }

  if (!goal) {
    return <ErrorState title="Savings goal unavailable" description="This goal could not be found." />
  }

  const contributions = goal.contributions ?? []
  const canContribute = goal.status === 'active' && goal.remaining_amount !== '0.00'

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-brand">{goal.name}</h1>
            <Badge variant={goal.status === 'completed' ? 'success' : 'outline'}>
              {goal.status === 'completed' ? 'Completed' : 'Active'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{goal.description || 'No description provided.'}</p>
          <p className="mt-1 text-xs text-muted-foreground">Target date: {formatDate(goal.target_date)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/savings">Back to goals</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/savings?edit=${goal.id}`}>Edit goal</Link>
          </Button>
          {goal.status === 'completed' ? (
            <Button variant="outline" disabled={reopening} onClick={() => void handleReopen()}>
              {reopening ? 'Reopening...' : 'Reopen goal'}
            </Button>
          ) : null}
          <Button variant="danger" onClick={() => setPendingDeleteGoal(true)}>
            Delete goal
          </Button>
        </div>
      </div>

      {success ? <p className="text-sm text-brand-accent">{success}</p> : null}
      {error ? <ErrorState title="Something went wrong" description={error} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>Progress</CardTitle>
          <CardDescription>Saved amounts come from contribution history, not account balances.</CardDescription>
        </CardHeader>
        <CardContent>
          <SavingsProgress goal={goal} />
        </CardContent>
      </Card>

      {canContribute ? (
        <Card>
          <CardHeader>
            <CardTitle>Add contribution</CardTitle>
            <CardDescription>
              Remaining target: {formatMoney(goal.remaining_amount)}. Contributions cannot exceed this amount.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} noValidate>
              <div className="space-y-2">
                <Label htmlFor="amount">Amount</Label>
                <Input id="amount" inputMode="decimal" className="text-brand-accent" {...register('amount')} />
                {errors.amount ? <p className="text-sm text-destructive">{errors.amount.message}</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="contribution_date">Contribution date</Label>
                <Input id="contribution_date" type="date" {...register('contribution_date')} />
                {errors.contribution_date ? (
                  <p className="text-sm text-destructive">{errors.contribution_date.message}</p>
                ) : null}
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="note">Note</Label>
                <Input id="note" {...register('note')} />
                {errors.note ? <p className="text-sm text-destructive">{errors.note.message}</p> : null}
              </div>
              {formError ? <p className="text-sm text-destructive md:col-span-2">{formError}</p> : null}
              <div className="md:col-span-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : 'Add contribution'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          title={goal.status === 'completed' ? 'This goal is completed' : 'No remaining amount'}
          description={
            goal.status === 'completed'
              ? 'Reopen the goal and raise the target if you want to keep contributing.'
              : 'This goal cannot receive more contributions right now.'
          }
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Contribution history</CardTitle>
          <CardDescription>Each contribution is stored separately and used to calculate saved progress.</CardDescription>
        </CardHeader>
        <CardContent>
          {contributions.length === 0 ? (
            <EmptyState title="No contributions yet" description="Add the first contribution to start tracking this goal." />
          ) : (
            <ul className="space-y-3">
              {contributions.map((contribution) => (
                <li
                  key={contribution.id}
                  className="flex flex-col gap-3 rounded-lg border border-border px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-brand-accent">{formatMoney(contribution.amount)}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(contribution.contribution_date)}
                      {contribution.note ? ` · ${contribution.note}` : ''}
                      {contribution.transfer_id ? ' · Linked transfer' : ''}
                      {contribution.reversed_at ? ' · Reversed' : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">Recorded {formatDate(contribution.created_at.slice(0, 10))}</p>
                  </div>
                  {contribution.transfer_id ? (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/transfers/${contribution.transfer_id}`}>View transfer</Link>
                    </Button>
                  ) : (
                    <Button variant="danger" size="sm" onClick={() => setPendingDeleteContribution(contribution)}>
                      Delete
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={pendingDeleteGoal}
        title="Delete this savings goal?"
        description="This removes the goal and its contribution history. Account balances stay unchanged."
        confirmLabel="Delete goal"
        confirming={deleting}
        onConfirm={() => void handleDeleteGoal()}
        onOpenChange={setPendingDeleteGoal}
      />
      <ConfirmDialog
        open={pendingDeleteContribution !== null}
        title="Delete this contribution?"
        description="The saved amount and goal status will be recalculated from the remaining history."
        confirmLabel="Delete contribution"
        confirming={deleting}
        onConfirm={() => void handleDeleteContribution()}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDeleteContribution(null)
          }
        }}
      />
    </div>
  )
}
