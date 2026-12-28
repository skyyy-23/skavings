import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/PageState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMoney, isCreditTransaction, transactionAmountClass, transactionLabel } from '@/lib/money'
import type { Transaction } from '@/types/finance'

type RecentTransactionsProps = {
  transactions: Transaction[]
}

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Recent transactions</CardTitle>
          <CardDescription>Latest activity across all of your accounts.</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/transactions">View all</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
          <EmptyState
            title="No transactions yet"
            description="Income and expenses will show up here after you record them."
          />
        ) : (
          <ul className="space-y-3">
            {transactions.map((transaction) => (
              <li key={transaction.id}>
                <Link
                  to={`/transactions/${transaction.id}`}
                  className="flex flex-col gap-2 rounded-lg border border-border px-3 py-3 hover:bg-muted sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-brand">
                        {transaction.description || transaction.category?.name || 'Transaction'}
                      </p>
                      <Badge variant={isCreditTransaction(transaction.type) ? 'success' : 'danger'}>
                        {transactionLabel(transaction.type)}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {transaction.transaction_date} · {transaction.account?.name} · {transaction.category?.name ?? 'Transfer'}
                    </p>
                  </div>
                  <p className={`font-semibold ${transactionAmountClass(transaction.type)}`}>
                    {isCreditTransaction(transaction.type) ? '+' : '-'}
                    {formatMoney(transaction.amount, transaction.account?.currency ?? 'PHP')}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
