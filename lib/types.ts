export type Category = 'Income' | 'Expense' | 'Anticipated'

export type Group =
  | 'Income'
  | 'Housing'
  | 'Transportation'
  | 'Food'
  | 'Subscriptions'
  | 'Financial'
  | 'Other'

export const GROUPS: Group[] = [
  'Income',
  'Housing',
  'Transportation',
  'Food',
  'Subscriptions',
  'Financial',
  'Other',
]

export const EXPENSE_GROUP_ORDER: Group[] = [
  'Housing',
  'Transportation',
  'Food',
  'Subscriptions',
  'Financial',
  'Other',
]

export type BudgetRow = {
  id: string
  item: string
  category: Category
  amount: number
  notes: string
  group: Group | null
}

export type BudgetTotals = {
  income: number
  expenses: number
  surplus: number
  surplusPostMazda: number
}
