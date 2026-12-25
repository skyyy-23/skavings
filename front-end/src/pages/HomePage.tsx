import { ShieldCheck, Sparkles } from 'lucide-react'
import { HealthStatusCard } from '@/components/HealthStatusCard'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'

const foundationItems = [
  {
    title: 'Laravel API',
    description: 'Versioned REST endpoints under /api/v1, ready for later finance modules.',
  },
  {
    title: 'React shell',
    description: 'A responsive client with routing, shared layout, and environment-based API access.',
  },
  {
    title: 'MySQL connection',
    description: 'Local MariaDB connectivity configured through environment variables.',
  },
]

export function HomePage() {
  const { user } = useAuth()

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl bg-brand px-6 py-8 text-white sm:px-8">
        <Badge className="mb-4 bg-brand-accent text-brand hover:bg-brand-accent">
          Phase 2 authentication
        </Badge>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          Welcome back{user ? `, ${user.name}` : ''}.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
          You are signed in as {user?.email}. Account, transaction, and savings tools
          will be added in later milestones.
        </p>
      </section>

      <HealthStatusCard />

      <section className="grid gap-4 md:grid-cols-3">
        {foundationItems.map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Coming in later milestones</CardTitle>
          <CardDescription>
            These areas stay unimplemented until they are approved.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <UpcomingItem
            icon={ShieldCheck}
            title="Session security"
            description="Authentication uses Sanctum cookies and CSRF protection. Tokens are not stored in the browser."
          />
          <UpcomingItem
            icon={Sparkles}
            title="Finance and AI features"
            description="Accounts, transactions, budgets, savings goals, and AI assistance are out of scope for now."
          />
        </CardContent>
      </Card>
    </div>
  )
}

function UpcomingItem({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof ShieldCheck
  title: string
  description: string
}) {
  return (
    <div className="flex gap-3 rounded-lg border border-border bg-background p-4">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-brand-accent">
        <Icon className="size-4" />
      </div>
      <div>
        <p className="font-medium text-brand">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
