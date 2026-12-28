import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { createSavingsGoal, deleteSavingsGoal, listSavingsGoals, updateSavingsGoal } from '@/lib/finance-api'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/auth-errors'
import { savingsGoalSchema, type SavingsGoalFormValues } from '@/lib/finance-schemas'
import { formatDate, formatMoney, sumMoney } from '@/lib/money'
import type { SavingsGoal } from '@/types/finance'
import { SavingsProgress } from '@/components/savings/SavingsProgress'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/PageState'
import { SummaryCard } from '@/components/dashboard/SummaryCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const emptyGoalForm: SavingsGoalFormValues = {
  name: '',
  description: '',
  target_amount: '',
  target_date: '',
}

export function SavingsGoalsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [goals, setGoals] = useState<SavingsGoal[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editing, setEditing] = useState<SavingsGoal | null>(null)
  const [pendingDelete, setPendingDelete] = useState<SavingsGoal | null>(null)
  const [deleting, setDeleting] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<SavingsGoalFormValues>({
    resolver: zodResolver(savingsGoalSchema),
    defaultValues: emptyGoalForm,
  })

  const totals = useMemo(() => {
    const active = goals.filter((goal) => goal.status === 'active')
    const completed = goals.filter((goal) => goal.status === 'completed')

    return {
      saved: sumMoney(goals.map((goal) => goal.current_amount)),
      target: sumMoney(goals.map((goal) => goal.target_amount)),
      active: active.length,
      completed: completed.length,
    }
  }, [goals])

  const loadGoals = async () => {
    setLoading(true)
    setError(null)

    try {
      setGoals(await listSavingsGoals())
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load savings goals.'))
    } finally {
      setLoading(false)
    }
  }

  const startEdit = (goal: SavingsGoal) => {
    setEditing(goal)
    setSuccess(null)
    setFormError(null)
    reset({
      name: goal.name,
      description: goal.description ?? '',
      target_amount: goal.target_amount,
      target_date: goal.target_date ?? '',
    })
  }

  useEffect(() => {
    void loadGoals()
  }, [])

  useEffect(() => {
    const editId = searchParams.get('edit')

    if (!editId || goals.length === 0) {
      return
    }

    const goal = goals.find((item) => String(item.id) === editId)

    if (goal) {
      startEdit(goal)
      setSearchParams({}, { replace: true })
    }
  }, [goals, searchParams, setSearchParams])

  const onSubmit = handleSubmit(async (values) => {
    setSuccess(null)
    setFormError(null)

    const payload = {
      name: values.name,
      description: values.description || null,
      target_amount: values.target_amount,
      target_date: values.target_date || null,
    }

    try {
      if (editing) {
        await updateSavingsGoal(editing.id, payload)
        setSuccess('Savings goal updated.')
      } else {
        await createSavingsGoal(payload)
        setSuccess('Savings goal created.')
      }

      setEditing(null)
      reset(emptyGoalForm)
      setSearchParams({}, { replace: true })
      await loadGoals()
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err)
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'name' || field === 'description' || field === 'target_amount' || field === 'target_date') {
          setFieldError(field, { message })
        }
      })
      setFormError(getApiErrorMessage(err, 'Unable to save this savings goal.'))
    }
  })

  const handleDelete = async () => {
    if (!pendingDelete) {
      return
    }

    setDeleting(true)

    try {
      await deleteSavingsGoal(pendingDelete.id)
      setSuccess(`${pendingDelete.name} was deleted.`)
      setPendingDelete(null)
      if (editing?.id === pendingDelete.id) {
        setEditing(null)
        reset(emptyGoalForm)
      }
      await loadGoals()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete this savings goal.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-brand">Savings goals</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track money you set aside toward a target. Standalone contributions do not move account balances. A linked transfer can fund a goal.
        </p>
      </div>

      {success ? <p className="text-sm text-brand-accent">{success}</p> : null}
      {loading ? <LoadingState title="Loading savings goals" description="Fetching your goals and progress." /> : null}
      {error ? <ErrorState title="Could not load savings goals" description={error} /> : null}

      {!loading && !error ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total Saved" amount={totals.saved} hint="Across all goals" amountClassName="text-brand-accent" />
            <SummaryCard label="Total Target Amount" amount={totals.target} hint="Combined targets" />
            <Card>
              <CardHeader>
                <CardDescription>Active Goals</CardDescription>
                <CardTitle className="text-2xl">{totals.active}</CardTitle>
                <p className="text-xs text-muted-foreground">Still open</p>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Completed Goals</CardDescription>
                <CardTitle className="text-2xl text-brand-accent">{totals.completed}</CardTitle>
                <p className="text-xs text-muted-foreground">Target reached</p>
              </CardHeader>
            </Card>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>{editing ? 'Edit savings goal' : 'New savings goal'}</CardTitle>
              <CardDescription>Set a target. Contributions are recorded separately from account transactions.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="name">Goal name</Label>
                  <Input id="name" {...register('name')} />
                  {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="target_amount">Target amount</Label>
                  <Input id="target_amount" inputMode="decimal" {...register('target_amount')} />
                  {errors.target_amount ? (
                    <p className="text-sm text-destructive">{errors.target_amount.message}</p>
                  ) : null}
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" {...register('description')} />
                  {errors.description ? <p className="text-sm text-destructive">{errors.description.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="target_date">Target date</Label>
                  <Input id="target_date" type="date" {...register('target_date')} />
                  {errors.target_date ? <p className="text-sm text-destructive">{errors.target_date.message}</p> : null}
                </div>
                {formError ? <p className="text-sm text-destructive md:col-span-2">{formError}</p> : null}
                <div className="flex gap-2 md:col-span-2">
                  <Button type="submit" disabled={isSubmitting}>
                    <Plus className="size-4" />
                    {isSubmitting ? 'Saving...' : editing ? 'Save goal' : 'Create goal'}
                  </Button>
                  {editing ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditing(null)
                        setFormError(null)
                        reset(emptyGoalForm)
                      }}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          {goals.length === 0 ? (
            <EmptyState
              title="No savings goals yet"
              description="Create your first goal to start tracking progress toward a target amount."
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {goals.map((goal) => (
                <Card key={goal.id} className={goal.status === 'completed' ? 'ring-brand-accent/40' : undefined}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <CardTitle>{goal.name}</CardTitle>
                        <CardDescription>{goal.description || 'No description'}</CardDescription>
                      </div>
                      <Badge variant={goal.status === 'completed' ? 'success' : 'outline'}>
                        {goal.status === 'completed' ? 'Completed' : 'Active'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <SavingsProgress goal={goal} />
                    <p className="text-xs text-muted-foreground">Target date: {formatDate(goal.target_date)}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatMoney(goal.current_amount)} saved of {formatMoney(goal.target_amount)}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/savings/${goal.id}`}>Details</Link>
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => startEdit(goal)}>
                        Edit
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setPendingDelete(goal)}>
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this savings goal?"
        description="This removes the goal and its contribution history. Account balances stay unchanged."
        confirmLabel="Delete goal"
        confirming={deleting}
        onConfirm={() => void handleDelete()}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDelete(null)
          }
        }}
      />
    </div>
  )
}
