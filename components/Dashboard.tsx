'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { SurplusDial } from './SurplusDial'
import { RowCard } from './RowCard'
import { RowDialog } from './RowDialog'
import type { BudgetRow, Group } from '@/lib/types'
import { EXPENSE_GROUP_ORDER } from '@/lib/types'

type DialogMode =
  | { kind: 'edit'; row: BudgetRow }
  | { kind: 'create'; defaultGroup?: Group }
  | null

type Props = { initialRows: BudgetRow[]; initialError: string | null }

const MAZDA_KEYS = ['mazda', 'car loan']

function isMazdaRow(item: string) {
  const lower = item.toLowerCase()
  return MAZDA_KEYS.some((k) => lower.includes(k))
}

const GROUP_ACCENT: Record<Group, string> = {
  Income: 'text-sage-deep',
  Housing: 'text-ink',
  Transportation: 'text-ink',
  Food: 'text-ink',
  Subscriptions: 'text-ink',
  Financial: 'text-ink',
  Other: 'text-ink',
}

export function Dashboard({ initialRows, initialError }: Props) {
  const [rows, setRows] = useState<BudgetRow[]>(initialRows)
  const [error] = useState<string | null>(initialError)
  const [whatIf, setWhatIf] = useState(false)
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [dialog, setDialog] = useState<DialogMode>(null)

  const incomeRows = rows.filter((r) => r.category === 'Income')
  const expenseRows = rows.filter((r) => r.category === 'Expense')

  const grouped = useMemo(() => {
    const buckets: Record<Group, BudgetRow[]> = {
      Income: [],
      Housing: [],
      Transportation: [],
      Food: [],
      Subscriptions: [],
      Financial: [],
      Other: [],
    }
    for (const r of expenseRows) {
      const g: Group = r.group ?? 'Other'
      if (g === 'Income') buckets.Other.push(r)
      else buckets[g].push(r)
    }
    for (const g of Object.keys(buckets) as Group[]) {
      buckets[g].sort((a, b) => b.amount - a.amount)
    }
    return buckets
  }, [expenseRows])

  const totals = useMemo(() => {
    const income = incomeRows.reduce((s, r) => s + r.amount, 0)
    const liveExpenses = expenseRows.reduce((s, r) => s + r.amount, 0)
    const expenses = expenseRows.reduce(
      (s, r) => (whatIf && excluded.has(r.id) ? s : s + r.amount),
      0
    )
    const mazda = expenseRows
      .filter((r) => isMazdaRow(r.item))
      .reduce((s, r) => s + r.amount, 0)
    return {
      income,
      expenses,
      surplus: income - expenses,
      liveSurplus: income - liveExpenses,
      surplusPostMazda: income - liveExpenses + mazda,
      mazda,
    }
  }, [incomeRows, expenseRows, whatIf, excluded])

  function toggleExclude(id: string) {
    setExcluded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function onSaved(row: BudgetRow) {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.id === row.id)
      if (idx === -1) return [...prev, row]
      const copy = [...prev]
      copy[idx] = row
      return copy
    })
  }
  function onDeleted(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id))
    setExcluded((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  async function logout() {
    await fetch('/api/auth', { method: 'DELETE' })
    window.location.href = '/login'
  }

  if (error) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="font-serif text-2xl text-terra mb-3">
            Could not load budget
          </p>
          <p className="text-sm text-muted whitespace-pre-wrap">{error}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-cream pb-24">
      <header className="px-6 sm:px-10 pt-10 pb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted">
            Personal budget
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-ink mt-1">
            Live dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <WhatIfToggle active={whatIf} onChange={setWhatIf} />
          <button
            onClick={logout}
            className="text-xs text-muted hover:text-ink transition-colors px-3 py-2"
          >
            log out
          </button>
        </div>
      </header>

      <section className="px-6 sm:px-10 grid lg:grid-cols-2 gap-10 items-center">
        <div className="flex justify-center">
          <SurplusDial
            income={totals.income}
            expenses={totals.expenses}
            whatIfActive={whatIf && excluded.size > 0}
          />
        </div>
        <div className="space-y-3">
          <Stat label="Income" value={totals.income} accent="sage" />
          <Stat
            label={whatIf && excluded.size > 0 ? 'Expenses (what-if)' : 'Expenses'}
            value={totals.expenses}
            accent="ink"
          />
          {whatIf && excluded.size > 0 && (
            <p className="text-xs text-muted pl-1">
              Live expenses: $
              {(totals.income - totals.liveSurplus).toLocaleString('en-US')} ·{' '}
              {excluded.size} item{excluded.size === 1 ? '' : 's'} excluded
            </p>
          )}
          {totals.mazda > 0 && (
            <MazdaProjection
              currentSurplus={totals.liveSurplus}
              postMazda={totals.surplusPostMazda}
            />
          )}
        </div>
      </section>

      <Section
        title="Income"
        accent={GROUP_ACCENT.Income}
        subtotal={totals.income}
        onAdd={() => setDialog({ kind: 'create', defaultGroup: 'Income' })}
      >
        <CardGrid>
          {incomeRows.map((r) => (
            <RowCard
              key={r.id}
              row={r}
              whatIf={whatIf}
              excluded={excluded.has(r.id)}
              onToggle={() => toggleExclude(r.id)}
              onEdit={() => setDialog({ kind: 'edit', row: r })}
            />
          ))}
          {incomeRows.length === 0 && <EmptyHint label="No income rows" />}
        </CardGrid>
      </Section>

      {EXPENSE_GROUP_ORDER.map((g) => {
        const groupRows = grouped[g]
        if (groupRows.length === 0) return null
        const groupSubtotal = groupRows.reduce(
          (s, r) =>
            whatIf && excluded.has(r.id) ? s : s + r.amount,
          0
        )
        const groupLive = groupRows.reduce((s, r) => s + r.amount, 0)
        return (
          <Section
            key={g}
            title={g}
            accent={GROUP_ACCENT[g]}
            subtotal={groupSubtotal}
            liveSubtotal={groupLive !== groupSubtotal ? groupLive : undefined}
            onAdd={() => setDialog({ kind: 'create', defaultGroup: g })}
            sub={`${groupRows.length} row${groupRows.length === 1 ? '' : 's'}`}
          >
            <CardGrid>
              {groupRows.map((r) => (
                <RowCard
                  key={r.id}
                  row={r}
                  whatIf={whatIf}
                  excluded={excluded.has(r.id)}
                  onToggle={() => toggleExclude(r.id)}
                  onEdit={() => setDialog({ kind: 'edit', row: r })}
                />
              ))}
            </CardGrid>
          </Section>
        )
      })}

      <RowDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        onSaved={onSaved}
        onDeleted={onDeleted}
      />
    </main>
  )
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent: 'sage' | 'ink'
}) {
  return (
    <div className="flex items-baseline justify-between border-b border-line pb-3">
      <p className="text-xs uppercase tracking-[0.18em] text-muted">{label}</p>
      <p
        className={`font-serif text-2xl ${
          accent === 'sage' ? 'text-sage-deep' : 'text-ink'
        }`}
      >
        ${value.toLocaleString('en-US')}
      </p>
    </div>
  )
}

function MazdaProjection({
  currentSurplus,
  postMazda,
}: {
  currentSurplus: number
  postMazda: number
}) {
  const delta = postMazda - currentSurplus
  return (
    <div className="mt-2 p-4 rounded-xl bg-gold/10 border border-gold/30">
      <p className="text-[10px] uppercase tracking-[0.18em] text-gold font-medium">
        July 2026 projection
      </p>
      <p className="font-serif text-base text-ink mt-1">
        Surplus jumps to{' '}
        <span className="font-bold">
          ${postMazda.toLocaleString('en-US')}
        </span>{' '}
        / mo when the Mazda loan is paid off
        <span className="text-muted text-sm"> (+${delta.toLocaleString('en-US')})</span>
      </p>
    </div>
  )
}

function WhatIfToggle({
  active,
  onChange,
}: {
  active: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      onClick={() => onChange(!active)}
      className={`relative px-4 py-2 rounded-full border text-xs uppercase tracking-[0.16em] transition-colors ${
        active
          ? 'bg-gold/20 border-gold/40 text-gold'
          : 'bg-white border-line text-muted hover:border-ink/40'
      }`}
    >
      {active ? 'what-if mode on' : 'what-if mode'}
    </button>
  )
}

function Section({
  title,
  sub,
  subtotal,
  liveSubtotal,
  accent,
  children,
  onAdd,
}: {
  title: string
  sub?: string
  subtotal?: number
  liveSubtotal?: number
  accent?: string
  children: React.ReactNode
  onAdd: () => void
}) {
  return (
    <section className="px-6 sm:px-10 mt-12">
      <div className="flex items-end justify-between mb-4 border-b border-line pb-3">
        <div className="flex items-baseline gap-3">
          <h2 className={`font-serif text-2xl ${accent ?? 'text-ink'}`}>
            {title}
          </h2>
          {sub && <p className="text-xs text-muted">{sub}</p>}
        </div>
        <div className="flex items-baseline gap-4">
          {subtotal !== undefined && (
            <p className="font-serif text-lg text-ink">
              ${subtotal.toLocaleString('en-US')}
              {liveSubtotal !== undefined && (
                <span className="text-xs text-muted ml-2">
                  / ${liveSubtotal.toLocaleString('en-US')} live
                </span>
              )}
            </p>
          )}
          <button
            onClick={onAdd}
            className="text-xs uppercase tracking-[0.16em] text-muted hover:text-ink transition-colors"
          >
            + add
          </button>
        </div>
      </div>
      {children}
    </section>
  )
}

function CardGrid({ children }: { children: React.ReactNode }) {
  return (
    <AnimatePresence mode="popLayout">
      <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

function EmptyHint({ label }: { label: string }) {
  return (
    <p className="text-sm text-muted col-span-full italic py-6">{label}</p>
  )
}
