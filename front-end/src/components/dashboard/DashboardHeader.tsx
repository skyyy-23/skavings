import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { DashboardPeriod } from '@/types/dashboard'

type DashboardHeaderProps = {
  name?: string
  period?: DashboardPeriod
}

export function DashboardHeader({ name, period }: DashboardHeaderProps) {
  return (
    <section className="overflow-hidden rounded-2xl bg-brand px-6 py-8 text-white sm:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Badge className="mb-4 bg-brand-accent text-brand hover:bg-brand-accent">
            Financial overview
          </Badge>
          <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back{name ? `, ${name}` : ''}.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
            {period
              ? `Showing ${period.from} to ${period.to} (${period.timezone}). Total balance stays all-time.`
              : 'Review balances, cash flow, and recent activity.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" className="bg-brand-accent text-brand hover:bg-brand-accent/90" asChild>
            <Link to="/transactions/new">Add transaction</Link>
          </Button>
          <Button size="sm" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10" asChild>
            <Link to="/accounts/new">Add account</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
