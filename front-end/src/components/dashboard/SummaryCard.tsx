import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMoney } from '@/lib/money'

type SummaryCardProps = {
  label: string
  amount: string
  hint?: string
  amountClassName?: string
}

export function SummaryCard({ label, amount, hint, amountClassName }: SummaryCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className={`text-2xl ${amountClassName ?? ''}`}>{formatMoney(amount)}</CardTitle>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </CardHeader>
    </Card>
  )
}
