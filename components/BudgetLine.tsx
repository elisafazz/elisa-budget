'use client'

import { motion } from 'framer-motion'
import type { BudgetRow } from '@/lib/types'

type Props = {
  row: BudgetRow
  whatIf: boolean
  excluded: boolean
  onToggle: () => void
  onEdit: () => void
}

export function BudgetLine({ row, whatIf, excluded, onToggle, onEdit }: Props) {
  const isIncome = row.category === 'Income'
  const interactive = whatIf ? !isIncome : true
  const dim = whatIf && excluded

  function handleClick() {
    if (whatIf && !isIncome) onToggle()
    else onEdit()
  }

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={!interactive}
      animate={{ opacity: dim ? 0.4 : 1 }}
      transition={{ duration: 0.15 }}
      whileHover={interactive ? { backgroundColor: 'rgba(31,29,26,0.04)' } : undefined}
      className={`w-full text-left flex items-center justify-between gap-3 py-1 px-2 ${
        interactive ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      <span className="text-sm text-ink truncate min-w-0 flex-1">
        {row.item}
      </span>
      <span
        className={`text-sm tabular-nums shrink-0 ${
          dim ? 'line-through text-muted' : isIncome ? 'text-sage-deep' : 'text-ink'
        }`}
      >
        ${row.amount.toLocaleString('en-US')}
      </span>
    </motion.button>
  )
}
