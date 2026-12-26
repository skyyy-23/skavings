import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import {
  createBudget,
  deleteBudget,
  getBudgetOverview,
  listCategories,
  updateBudget,
} from '@/lib/finance-api'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/auth-errors'
import { monthLabels } from '@/lib/category-icons'
import { budgetSchema, type BudgetFormValues } from '@/lib/finance-schemas'
import type { Budget, BudgetOverview, Category } from '@/types/finance'
import { BudgetProgress } from '@/components/budgets/BudgetProgress'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/PageState'
import { SummaryCard } from '@/components/dashboard/SummaryCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

function yearOptions(selectedYear: number, currentYear: number): number[] {
  const years = new Set<number>([selectedYear, currentYear - 1, currentYear, currentYear + 1])

  return Array.from(years).sort((left, right) => left - right)
}

export function BudgetsPage() {
  const [month, setMonth] = useState<number | null>(null)
  const [year, setYear] = useState<number | null>(null)
  const [overview, setOverview] = useState<BudgetOverview | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editing, setEditing] = useState<Budget | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Budget | null>(null)
  const [deleting, setDeleting] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      category_id: '',
      amount: '',
      month: '',
      year: '',
    },
  })

  const expenseCategories = useMemo(() => {
    const active = categories.filter((category) => category.type === 'expense' && category.is_active)

    if (
      editing?.category &&
      !active.some((category) => category.id === editing.category_id)
    ) {
      return [
        ...active,
        {
          id: editing.category.id,
          name: editing.category.name,
          type: editing.category.type,
          icon: editing.category.icon,
          color: editing.category.color,
          is_active: editing.category.is_active,
          is_system: editing.category.is_system,
          created_at: '',
          updated_at: '',
        },
      ]
    }

    return active
  }, [categories, editing])

  const loadOverview = async (nextMonth?: number, nextYear?: number) => {
    setLoading(true)
    setError(null)

    try {
      const data = await getBudgetOverview({
        month: nextMonth,
        year: nextYear,
      })
      setOverview(data)
      setMonth(data.month)
      setYear(data.year)
      return data
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load budgets.'))
      return null
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const load = async () => {
      try {
        const [data, categoryData] = await Promise.all([
          getBudgetOverview(),
          listCategories('expense'),
        ])
        setOverview(data)
        setMonth(data.month)
        setYear(data.year)
        setCategories(categoryData)
        reset({
          category_id: '',
          amount: '',
          month: String(data.month),
          year: String(data.year),
        })
      } catch (err) {
        setError(getApiErrorMessage(err, 'Unable to load budgets.'))
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [reset])

  const changePeriod = async (nextMonth: number, nextYear: number) => {
    setSuccess(null)
    setEditing(null)
    const data = await loadOverview(nextMonth, nextYear)
    if (data) {
      reset({
        category_id: '',
        amount: '',
        month: String(data.month),
        year: String(data.year),
      })
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setSuccess(null)
    setFormError(null)

    try {
      if (editing) {
        await updateBudget(editing.id, { amount: values.amount })
        setSuccess('Budget updated.')
      } else {
        await createBudget({
          category_id: Number(values.category_id),
          amount: values.amount,
          month: Number(values.month),
          year: Number(values.year),
        })
        setSuccess('Budget created.')
      }

      setEditing(null)
      const data = await loadOverview(Number(values.month), Number(values.year))
      reset({
        category_id: '',
        amount: '',
        month: String(data?.month ?? values.month),
        year: String(data?.year ?? values.year),
      })
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err)
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'category_id' || field === 'amount' || field === 'month' || field === 'year') {
          setFieldError(field, { message })
        }
      })
      setFormError(getApiErrorMessage(err, 'Unable to save this budget.'))
    }
  })

  const startEdit = (budget: Budget) => {
    setEditing(budget)
    setSuccess(null)
    setFormError(null)
    reset({
      category_id: String(budget.category_id),
      amount: budget.amount,
      month: String(budget.month),
      year: String(budget.year),
    })
  }

  const handleDelete = async () => {
    if (!pendingDelete) {
      return
    }

    setDeleting(true)

    try {
      await deleteBudget(pendingDelete.id)
      setSuccess(`${pendingDelete.category?.name ?? 'Budget'} was deleted.`)
      setPendingDelete(null)
      if (month && year) {
        await loadOverview(month, year)
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete this budget.'))
    } finally {
      setDeleting(false)
    }
  }

  const remainingNegative = overview ? Number.parseFloat(overview.total_remaining) < 0 : false

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-brand">Budgets</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set monthly spending limits for expense categories and track actual spending.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Select
          value={month ? String(month) : undefined}
          onValueChange={(value) => {
            if (year) {
              void changePeriod(Number(value), year)
            }
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Month" />
          </SelectTrigger>
          <SelectContent>
            {monthLabels.map((label, index) => (
              <SelectItem key={label} value={String(index + 1)}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={year ? String(year) : undefined}
          onValueChange={(value) => {
            if (month) {
              void changePeriod(month, Number(value))
            }
          }}
        >
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            {(year ? yearOptions(year, overview?.year ?? year) : []).map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {success ? <p className="text-sm text-brand-accent">{success}</p> : null}
      {loading ? <LoadingState title="Loading budgets" description="Calculating this month's spending against your limits." /> : null}
      {error ? <ErrorState title="Could not load budgets" description={error} /> : null}

      {!loading && !error && overview ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Total Monthly Budget" amount={overview.total_budget} hint="Allocated limits" />
            <SummaryCard
              label="Total Spent"
              amount={overview.total_spent}
              hint="Expenses in budgeted categories"
              amountClassName="text-destructive"
            />
            <SummaryCard
              label="Remaining Budget"
              amount={overview.total_remaining}
              hint="Budget minus spending"
              amountClassName={remainingNegative ? 'text-destructive' : 'text-brand-accent'}
            />
            <Card>
              <CardHeader>
                <CardDescription>Categories Over Budget</CardDescription>
                <CardTitle className={`text-2xl ${overview.categories_over_budget > 0 ? 'text-destructive' : ''}`}>
                  {overview.categories_over_budget}
                </CardTitle>
                <p className="text-xs text-muted-foreground">Spending at or above the limit</p>
              </CardHeader>
            </Card>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>{editing ? 'Edit budget' : 'New budget'}</CardTitle>
              <CardDescription>
                Budgets apply to one expense category for a single month. Spending is calculated from your transactions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} noValidate>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Controller
                    control={control}
                    name="category_id"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={Boolean(editing)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select an expense category" />
                        </SelectTrigger>
                        <SelectContent>
                          {expenseCategories.map((category) => (
                            <SelectItem key={category.id} value={String(category.id)}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.category_id ? (
                    <p className="text-sm text-destructive">{errors.category_id.message}</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">Monthly budget</Label>
                  <Input id="amount" inputMode="decimal" className="text-destructive" {...register('amount')} />
                  {errors.amount ? <p className="text-sm text-destructive">{errors.amount.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label>Month</Label>
                  <Controller
                    control={control}
                    name="month"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange} disabled={Boolean(editing)}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select a month" />
                        </SelectTrigger>
                        <SelectContent>
                          {monthLabels.map((label, index) => (
                            <SelectItem key={label} value={String(index + 1)}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.month ? <p className="text-sm text-destructive">{errors.month.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label>Year</Label>
                  <Controller
                    control={control}
                    name="year"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange} disabled={Boolean(editing)}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select a year" />
                        </SelectTrigger>
                        <SelectContent>
                          {yearOptions(
                            Number(field.value) || year || overview?.year || 2026,
                            overview?.year || year || Number(field.value) || 2026,
                          ).map((option) => (
                            <SelectItem key={option} value={String(option)}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.year ? <p className="text-sm text-destructive">{errors.year.message}</p> : null}
                </div>
                {formError ? <p className="text-sm text-destructive md:col-span-2">{formError}</p> : null}
                <div className="flex gap-2 md:col-span-2">
                  <Button type="submit" disabled={isSubmitting}>
                    <Plus className="size-4" />
                    {isSubmitting ? 'Saving...' : editing ? 'Save budget' : 'Create budget'}
                  </Button>
                  {editing ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditing(null)
                        reset({
                          category_id: '',
                          amount: '',
                          month: String(month ?? ''),
                          year: String(year ?? ''),
                        })
                      }}
                    >
                      Cancel
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          {overview.budgets.length === 0 ? (
            <EmptyState
              title="No budgets for this month"
              description="Create your first monthly budget to start tracking spending against a category limit."
            />
          ) : (
            <div className="grid gap-4">
              {overview.budgets.map((budget) => (
                <Card key={budget.id}>
                  <CardContent className="space-y-4 pt-0">
                    <BudgetProgress budget={budget} />
                    {budget.category && !budget.category.is_active ? (
                      <p className="text-xs text-muted-foreground">
                        This category is archived. Historical spending still counts toward this budget.
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => startEdit(budget)}>
                        Edit
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => setPendingDelete(budget)}>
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
        title="Delete this budget?"
        description="This removes the monthly limit. Your transactions stay unchanged."
        confirmLabel="Delete budget"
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
