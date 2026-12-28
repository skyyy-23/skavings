import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  createTransaction,
  getTransaction,
  listAccounts,
  listCategories,
  updateTransaction,
} from '@/lib/finance-api'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/auth-errors'
import { transactionSchema, type TransactionFormValues } from '@/lib/finance-schemas'
import type { Account, Category } from '@/types/finance'
import { ErrorState, LoadingState } from '@/components/PageState'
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

export function TransactionFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
      account_id: '',
      category_id: '',
      amount: '',
      description: '',
      transaction_date: '',
    },
  })

  const selectedType = useWatch({ control, name: 'type' })
  const selectedCategoryId = useWatch({ control, name: 'category_id' })
  const filteredCategories = useMemo(
    () => categories.filter((category) => category.type === selectedType && category.is_active),
    [categories, selectedType],
  )

  useEffect(() => {
    const load = async () => {
      try {
        const [accountData, categoryData] = await Promise.all([
          listAccounts(isEdit),
          listCategories(undefined, isEdit),
        ])
        setAccounts(accountData.filter((account) => account.is_active || isEdit))
        setCategories(categoryData)

        if (id) {
          const transaction = await getTransaction(Number(id))
          if (transaction.transfer_id) {
            navigate(`/transfers/${transaction.transfer_id}`, { replace: true })
            return
          }
          reset({
            type: transaction.type === 'income' ? 'income' : 'expense',
            account_id: String(transaction.account_id),
            category_id: String(transaction.category_id ?? ''),
            amount: transaction.amount,
            description: transaction.description ?? '',
            transaction_date: transaction.transaction_date,
          })
        } else {
          reset({
            type: 'expense',
            account_id: '',
            category_id: '',
            amount: '',
            description: '',
            transaction_date: new Date().toISOString().slice(0, 10),
          })
        }
      } catch (error) {
        setLoadError(getApiErrorMessage(error, 'Unable to load the transaction form.'))
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [id, isEdit, reset])

  useEffect(() => {
    if (
      selectedCategoryId &&
      !filteredCategories.some((category) => String(category.id) === selectedCategoryId)
    ) {
      setValue('category_id', '')
    }
  }, [filteredCategories, selectedCategoryId, setValue])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      const payload = {
        type: values.type,
        account_id: Number(values.account_id),
        category_id: Number(values.category_id),
        amount: values.amount,
        description: values.description || null,
        transaction_date: values.transaction_date,
      }
      const transaction = isEdit
        ? await updateTransaction(Number(id), payload)
        : await createTransaction(payload)
      navigate(`/transactions/${transaction.id}`, { replace: true })
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error)
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field in values) {
          setError(field as keyof TransactionFormValues, { message })
        }
      })
      setFormError(getApiErrorMessage(error, 'Unable to save this transaction.'))
    }
  })

  if (loading) {
    return <LoadingState title="Loading form" description="Preparing accounts and categories." />
  }

  if (loadError) {
    return <ErrorState title="Form unavailable" description={loadError} />
  }

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <CardTitle>{isEdit ? 'Edit transaction' : 'New transaction'}</CardTitle>
        <CardDescription>Income increases an account balance. Expenses decrease it.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="space-y-2">
            <Label>Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Label>Account</Label>
            <Controller
              control={control}
              name="account_id"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select an account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((account) => (
                      <SelectItem key={account.id} value={String(account.id)}>
                        {account.name}
                        {account.is_active ? '' : ' (archived)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.account_id ? (
              <p className="text-sm text-destructive">{errors.account_id.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Controller
              control={control}
              name="category_id"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredCategories.map((category) => (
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                inputMode="decimal"
                className={selectedType === 'income' ? 'text-brand-accent' : 'text-destructive'}
                {...register('amount')}
              />
              {errors.amount ? <p className="text-sm text-destructive">{errors.amount.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="transaction_date">Date</Label>
              <Input id="transaction_date" type="date" {...register('transaction_date')} />
              {errors.transaction_date ? (
                <p className="text-sm text-destructive">{errors.transaction_date.message}</p>
              ) : null}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input id="description" {...register('description')} />
          </div>
          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
          <div className="flex gap-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create transaction'}
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to={isEdit ? `/transactions/${id}` : '/transactions'}>Cancel</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
