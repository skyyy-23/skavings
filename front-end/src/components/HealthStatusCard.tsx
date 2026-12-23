import { useEffect, useState } from 'react'
import { Activity, Database, Server } from 'lucide-react'
import { api } from '@/lib/api'
import type { HealthResponse } from '@/types/health'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

type HealthState =
  | { kind: 'loading' }
  | { kind: 'ready'; data: HealthResponse }
  | { kind: 'error'; message: string }

export function HealthStatusCard() {
  const [health, setHealth] = useState<HealthState>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false

    api
      .get<HealthResponse>('/health')
      .then((response) => {
        if (!cancelled) {
          setHealth({ kind: 'ready', data: response.data })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHealth({
            kind: 'error',
            message: 'The API could not be reached. Confirm the Laravel server is running.',
          })
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const isHealthy = health.kind === 'ready' && health.data.status === 'ok'
  const badgeLabel =
    health.kind === 'loading' ? 'Checking' : isHealthy ? 'Connected' : 'Unavailable'

  return (
    <Card className="bg-card">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Backend health</CardTitle>
            <CardDescription>
              Live status from <code className="text-xs">GET /api/v1/health</code>
            </CardDescription>
          </div>
          <Badge variant={isHealthy ? 'default' : 'secondary'}>{badgeLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        <StatusItem
          icon={Server}
          label="API"
          value={
            health.kind === 'loading'
              ? 'Checking...'
              : health.kind === 'ready'
                ? health.data.service
                : 'Unreachable'
          }
        />
        <StatusItem
          icon={Database}
          label="Database"
          value={
            health.kind === 'loading'
              ? 'Checking...'
              : health.kind === 'ready'
                ? health.data.database
                : 'Unknown'
          }
        />
        <StatusItem
          icon={Activity}
          label="Checked at"
          value={
            health.kind === 'ready'
              ? new Date(health.data.timestamp).toLocaleString()
              : health.kind === 'error'
                ? health.message
                : 'Waiting for response'
          }
        />
      </CardContent>
    </Card>
  )
}

function StatusItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Server
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg bg-muted/70 p-3">
      <div className="mb-2 flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4 text-brand-accent" />
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-sm font-medium text-brand">{value}</p>
    </div>
  )
}
