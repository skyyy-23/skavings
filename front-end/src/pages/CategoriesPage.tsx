import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  archiveCategory,
  createCategory,
  listCategories,
  updateCategory,
} from '@/lib/finance-api'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/auth-errors'
import { categorySchema, type CategoryFormValues } from '@/lib/finance-schemas'
import type { Category, CategoryType } from '@/types/finance'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { EmptyState, ErrorState, LoadingState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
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

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [typeFilter, setTypeFilter] = useState<CategoryType | 'all'>('all')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [editing, setEditing] = useState<Category | null>(null)
  const [pendingArchive, setPendingArchive] = useState<Category | null>(null)
  const [archiving, setArchiving] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      type: 'expense',
      icon: '',
      color: '#36B887',
    },
  })

  const loadCategories = async () => {
    setLoading(true)
    setError(null)

    try {
      setCategories(
        await listCategories(typeFilter === 'all' ? undefined : typeFilter, includeArchived),
      )
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load categories.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCategories()
  }, [typeFilter, includeArchived])

  const onSubmit = handleSubmit(async (values) => {
    setSuccess(null)

    try {
      if (editing) {
        await updateCategory(editing.id, {
          name: values.name,
          icon: values.icon || null,
          color: values.color || null,
        })
        setSuccess('Category updated.')
      } else {
        await createCategory({
          ...values,
          icon: values.icon || null,
          color: values.color || null,
        })
        setSuccess('Category created.')
      }

      setEditing(null)
      reset({ name: '', type: values.type, icon: '', color: '#36B887' })
      await loadCategories()
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err)
      Object.entries(fieldErrors).forEach(([field, message]) => {
        if (field === 'name' || field === 'type' || field === 'icon' || field === 'color') {
          setFieldError(field, { message })
        }
      })
      setError(getApiErrorMessage(err, 'Unable to save this category.'))
    }
  })

  const startEdit = (category: Category) => {
    setEditing(category)
    reset({
      name: category.name,
      type: category.type,
      icon: category.icon ?? '',
      color: category.color ?? '#36B887',
    })
  }

  const handleArchive = async () => {
    if (!pendingArchive) {
      return
    }

    setArchiving(true)

    try {
      await archiveCategory(pendingArchive.id)
      setSuccess(`${pendingArchive.name} was archived.`)
      setPendingArchive(null)
      await loadCategories()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to archive this category.'))
    } finally {
      setArchiving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-brand">Categories</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          System categories are shared. You can add, edit, and archive your own custom categories.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as CategoryType | 'all')}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="income">Income</SelectItem>
            <SelectItem value="expense">Expense</SelectItem>
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(event) => setIncludeArchived(event.target.checked)}
          />
          Show archived categories
        </label>
      </div>

      {success ? <p className="text-sm text-brand-accent">{success}</p> : null}

      <Card>
        <CardHeader>
          <CardTitle>{editing ? 'Edit custom category' : 'New custom category'}</CardTitle>
          <CardDescription>Custom categories belong only to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} noValidate>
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
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={Boolean(editing)}
                  >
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
              <Label htmlFor="icon">Icon</Label>
              <Input id="icon" placeholder="Optional icon name" {...register('icon')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Input id="color" {...register('color')} />
            </div>
            <div className="flex gap-2 md:col-span-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : editing ? 'Save category' : 'Create category'}
              </Button>
              {editing ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditing(null)
                    reset({ name: '', type: 'expense', icon: '', color: '#36B887' })
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? <LoadingState title="Loading categories" description="Fetching income and expense categories." /> : null}
      {error ? <ErrorState title="Could not load categories" description={error} /> : null}
      {!loading && !error && categories.length === 0 ? (
        <EmptyState title="No categories found" description="Try another filter or create a custom category." />
      ) : null}

      <div className="grid gap-3 md:grid-cols-2">
        {categories.map((category) => (
          <Card key={category.id}>
            <CardContent className="flex items-center justify-between gap-3 pt-0">
              <div className="flex items-center gap-3">
                <span
                  className="size-3 rounded-full"
                  style={{ backgroundColor: category.color ?? '#36B887' }}
                />
                <div>
                  <p className="font-medium text-brand">{category.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{category.type}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={category.is_system ? 'secondary' : category.is_active ? 'outline' : 'danger'}>
                  {category.is_system ? 'System' : category.is_active ? 'Custom' : 'Archived'}
                </Badge>
                {!category.is_system && category.is_active ? (
                  <>
                    <Button variant="outline" size="sm" onClick={() => startEdit(category)}>
                      Edit
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => setPendingArchive(category)}>
                      Archive
                    </Button>
                  </>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={pendingArchive !== null}
        title="Archive this category?"
        description="Archived categories stay on historical transactions and cannot be used for new ones."
        confirmLabel="Archive category"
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
