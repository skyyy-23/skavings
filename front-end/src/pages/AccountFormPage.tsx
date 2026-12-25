import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { createAccount, getAccount, updateAccount } from '@/lib/finance-api'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/auth-errors'
import { accountSchema, type AccountFormValues } from '@/lib/finance-schemas'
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
import { Textarea } from '@/components/ui/textarea'

export function AccountFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: '',
      type: 'cash',
      opening_balance: '0.00',
      currency: 'PHP',
      description: '',
    },
  })

  useEffect(() => {
    if (!id) {
      return
    }

    getAccount(Number(id))
      .then((account) => {
        reset({
          name: account.name,
          type: account.type,
          opening_balance: account.opening_balance,
          currency: account.currency,
          description: account.description ?? '',
        })
      })
      .catch((error) => {
        setLoadError(getApiErrorMessage(error, 'Unable to load this account.'))
      })
      .finally(() => setLoading(false))
  }, [id, reset])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      const payload = {
        ...values,
        description: values.description || null,
      }
      const account = isEdit
        ? await updateAccount(Number(id), payload)
        : await createAccount(payload)
      navigate(`/accounts/${account.id}`, { replace: true })
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error)
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field in values) {
          setError(field as keyof AccountFormValues, { message })
        }
      })
      setFormError(getApiErrorMessage(error, 'Unable to save this account.'))
    }
  })

  if (loading) {
    return <LoadingState title="Loading account" description="Preparing the account form." />
  }

  if (loadError) {
    return <ErrorState title="Account unavailable" description={loadError} />
  }

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <CardTitle>{isEdit ? 'Edit account' : 'New account'}</CardTitle>
        <CardDescription>
          Opening balance is the starting amount. Current balance is calculated from transactions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit} noValidate>
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register('name')} />
            {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="bank">Bank</SelectItem>
                    <SelectItem value="ewallet">E-wallet</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.type ? <p className="text-sm text-destructive">{errors.type.message}</p> : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="opening_balance">Opening balance</Label>
              <Input id="opening_balance" inputMode="decimal" {...register('opening_balance')} />
              {errors.opening_balance ? (
                <p className="text-sm text-destructive">{errors.opening_balance.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" maxLength={3} {...register('currency')} />
              {errors.currency ? (
                <p className="text-sm text-destructive">{errors.currency.message}</p>
              ) : null}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register('description')} />
          </div>
          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
          <div className="flex gap-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create account'}
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to={isEdit ? `/accounts/${id}` : '/accounts'}>Cancel</Link>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
