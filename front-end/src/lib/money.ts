export function formatMoney(amount: string, currency = 'PHP'): string {
  const value = Number.parseFloat(amount)

  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0)
}

export function sumMoney(amounts: string[]): string {
  const totalCents = amounts.reduce((total, amount) => total + toCents(amount), 0)
  const sign = totalCents < 0 ? '-' : ''
  const absolute = Math.abs(totalCents)
  const pesos = Math.floor(absolute / 100)
  const cents = String(absolute % 100).padStart(2, '0')

  return `${sign}${pesos}.${cents}`
}

export function formatDate(value: string | null): string {
  if (!value) {
    return 'No target date'
  }

  const [year, month, day] = value.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const monthIndex = Number(month) - 1

  if (!year || monthIndex < 0 || monthIndex > 11 || !day) {
    return value
  }

  return `${months[monthIndex]} ${Number(day)}, ${year}`
}

function toCents(amount: string): number {
  const negative = amount.startsWith('-')
  const [pesos, fraction = '00'] = amount.replace('-', '').split('.')
  const cents = Number(pesos || '0') * 100 + Number(fraction.padEnd(2, '0').slice(0, 2))

  return negative ? -cents : cents
}

export function isCreditTransaction(type: string): boolean {
  return type === 'income' || type === 'transfer_in'
}

export function transactionLabel(type: string): string {
  switch (type) {
    case 'income':
      return 'Income'
    case 'expense':
      return 'Expense'
    case 'transfer_in':
      return 'Transfer in'
    case 'transfer_out':
      return 'Transfer out'
    default:
      return type
  }
}

export function transactionAmountClass(type: string): string {
  return isCreditTransaction(type) ? 'text-brand-accent' : 'text-destructive'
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
