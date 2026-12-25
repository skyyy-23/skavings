import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listAccounts } from '@/lib/finance-api'
import { formatMoney } from '@/lib/money'
import type { Account } from '@/types/finance'
import { HealthStatusCard } from '@/components/HealthStatusCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'

export function HomePage() {
  const { user } = useAuth()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listAccounts()
      .then(setAccounts)
      .catch(() => setAccounts([]))
      .finally(() => setLoading(false))
  }, [])

  const totalBalance = accounts
    .reduce((sum, account) => sum + Number.parseFloat(account.current_balance), 0)
    .toFixed(2)

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl bg-brand px-6 py-8 text-white sm:px-8">
        <Badge className="mb-4 bg-brand-accent text-brand hover:bg-brand-accent">
          Phase 3 financial management
        </Badge>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          Welcome back{user ? `, ${user.name}` : ''}.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
          You are signed in as {user?.email}. Manage accounts, categories, and income or expense
          transactions from the navigation.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Active accounts</CardDescription>
            <CardTitle className="text-2xl">{loading ? '—' : accounts.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Combined balance</CardDescription>
            <CardTitle className="text-2xl">
              {loading ? '—' : formatMoney(totalBalance)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Quick actions</CardDescription>
            <CardContent className="flex flex-wrap gap-2 px-0">
              <Button size="sm" asChild>
                <Link to="/transactions/new">Add transaction</Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link to="/accounts/new">Add account</Link>
              </Button>
            </CardContent>
          </CardHeader>
        </Card>
      </section>

      <HealthStatusCard />
    </div>
  )
}
