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

export function RowCard({ row, whatIf, excluded, onToggle, onEdit }: Props) {
  const isIncome = row.category === 'Income'
  const accent = isIncome ? 'sage' : 'ink'

  function handleClick() {
    if (whatIf && !isIncome) onToggle()
    else onEdit()
  }

  const dim = whatIf && excluded
  const interactive = whatIf ? !isIncome : true

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={!interactive}
      whileHover={interactive ? { y: -2 } : undefined}
      whileTap={interactive ? { scale: 0.99 } : undefined}
      animate={{ opacity: dim ? 0.4 : 1 }}
      transition={{ duration: 0.2 }}
      className={`group relative text-left w-full bg-white border rounded-2xl p-5 transition-colors ${
        dim
          ? 'border-line border-dashed'
          : isIncome
          ? 'border-sage/40 hover:border-sage'
          : 'border-line hover:border-ink/40'
      } ${interactive ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`font-serif text-lg text-${accent} truncate`}>
            {row.item}
          </p>
          {row.notes && (
            <p className="text-xs text-muted mt-1 line-clamp-2">{row.notes}</p>
          )}
        </div>
        <p
          className={`font-serif text-xl shrink-0 ${
            isIncome ? 'text-sage-deep' : 'text-ink'
          } ${dim ? 'line-through' : ''}`}
        >
          ${row.amount.toLocaleString('en-US')}
        </p>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span
          className={`text-[10px] uppercase tracking-[0.16em] ${
            isIncome ? 'text-sage-deep' : 'text-muted'
          }`}
        >
          {isIncome ? 'income' : 'expense'}
        </span>
        <span className="text-[10px] uppercase tracking-[0.16em] text-muted opacity-0 group-hover:opacity-100 transition-opacity">
          {whatIf && !isIncome
            ? excluded
              ? 'click to restore'
              : 'click to remove'
            : 'click to edit'}
        </span>
      </div>
    </motion.button>
  )
}
