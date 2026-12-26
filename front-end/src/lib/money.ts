export function formatMoney(amount: string, currency = 'PHP'): string {
  const value = Number.parseFloat(amount)

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)
}

export function transactionAmountClass(type: string): string {
  return type === 'income' ? 'text-brand-accent' : 'text-destructive'
}

export function accountTypeLabel(type: string): string {
  switch (type) {
    case 'cash':
      return 'Cash'
    case 'bank':
      return 'Bank'
    case 'ewallet':
      return 'E-wallet'
    default:
      return 'Other'
  }
}
