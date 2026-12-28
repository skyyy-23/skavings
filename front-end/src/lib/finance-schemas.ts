import { z } from 'zod'

const moneyPattern = /^-?\d+(\.\d{1,2})?$/
const positiveMoneyPattern = /^\d+(\.\d{1,2})?$/

export const accountSchema = z.object({
  name: z.string().min(1, 'Name is required.').max(255),
  type: z.enum(['cash', 'bank', 'ewallet', 'other']),
  opening_balance: z
    .string()
    .min(1, 'Opening balance is required.')
    .regex(moneyPattern, 'Enter a valid amount with up to 2 decimal places.'),
  currency: z.string().length(3, 'Currency must be a 3-letter code.'),
  description: z.string().max(1000).optional(),
})

export const categorySchema = z.object({
  name: z.string().min(1, 'Name is required.').max(255),
  type: z.enum(['income', 'expense']),
  icon: z.string().max(50).optional(),
  color: z.string().max(20).optional(),
})

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  account_id: z.string().min(1, 'Select an account.'),
  category_id: z.string().min(1, 'Select a category.'),
  amount: z
    .string()
    .min(1, 'Amount is required.')
    .regex(positiveMoneyPattern, 'Enter an amount greater than zero.')
    .refine((value) => Number.parseFloat(value) > 0, 'Amount must be greater than zero.'),
  description: z.string().max(255).optional(),
  transaction_date: z.string().min(1, 'Date is required.'),
})

export const budgetSchema = z.object({
  category_id: z.string().min(1, 'Select an expense category.'),
  amount: z
    .string()
    .min(1, 'Amount is required.')
    .regex(positiveMoneyPattern, 'Enter an amount greater than zero.')
    .refine((value) => Number.parseFloat(value) > 0, 'Amount must be greater than zero.'),
  month: z.string().min(1, 'Select a month.'),
  year: z.string().min(1, 'Select a year.'),
})

export const savingsGoalSchema = z.object({
  name: z.string().min(1, 'Goal name is required.').max(255),
  description: z.string().max(2000).optional(),
  target_amount: z
    .string()
    .min(1, 'Target amount is required.')
    .regex(positiveMoneyPattern, 'Enter an amount greater than zero.')
    .refine((value) => Number.parseFloat(value) > 0, 'Amount must be greater than zero.'),
  target_date: z.string().optional(),
})

export const savingsContributionSchema = z.object({
  amount: z
    .string()
    .min(1, 'Amount is required.')
    .regex(positiveMoneyPattern, 'Enter an amount greater than zero.')
    .refine((value) => Number.parseFloat(value) > 0, 'Amount must be greater than zero.'),
  contribution_date: z.string().min(1, 'Date is required.'),
  note: z.string().max(255).optional(),
})

export const transferSchema = z
  .object({
    from_account_id: z.string().min(1, 'Select a source account.'),
    to_account_id: z.string().min(1, 'Select a destination account.'),
    amount: z
      .string()
      .min(1, 'Amount is required.')
      .regex(positiveMoneyPattern, 'Enter an amount greater than zero.')
      .refine((value) => Number.parseFloat(value) > 0, 'Amount must be greater than zero.'),
    transfer_date: z.string().min(1, 'Date is required.'),
    description: z.string().max(1000).optional(),
    savings_goal_id: z.string().optional(),
  })
  .refine((values) => values.from_account_id !== values.to_account_id, {
    message: 'Source and destination accounts must be different.',
    path: ['to_account_id'],
  })

export type AccountFormValues = z.infer<typeof accountSchema>
export type CategoryFormValues = z.infer<typeof categorySchema>
export type TransactionFormValues = z.infer<typeof transactionSchema>
export type BudgetFormValues = z.infer<typeof budgetSchema>
export type SavingsGoalFormValues = z.infer<typeof savingsGoalSchema>
export type SavingsContributionFormValues = z.infer<typeof savingsContributionSchema>
export type TransferFormValues = z.infer<typeof transferSchema>
