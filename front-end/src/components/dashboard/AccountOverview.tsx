import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { accountTypeLabel, formatMoney } from '@/lib/money'
import type { Account } from '@/types/finance'

type AccountOverviewProps = {
  accounts: Account[]
}

export function AccountOverview({ accounts }: AccountOverviewProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Accounts</CardTitle>
          <CardDescription>Current calculated balances, including archived accounts.</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/accounts">Manage</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {accounts.length === 0 ? (
          <EmptyState
            title="No accounts yet"
            description="Create an account to start tracking balances."
          />
        ) : (
          <ul className="space-y-3">
            {accounts.map((account) => (
              <li key={account.id}>
                <Link
                  to={`/accounts/${account.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-3 hover:bg-muted"
                >
                  <div>
                    <p className="font-medium text-brand">{account.name}</p>
                    <p className="text-xs text-muted-foreground">{accountTypeLabel(account.type)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-brand">
                      {formatMoney(account.current_balance, account.currency)}
                    </p>
                    <Badge variant={account.is_active ? 'secondary' : 'outline'}>
                      {account.is_active ? 'Active' : 'Archived'}
                    </Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
