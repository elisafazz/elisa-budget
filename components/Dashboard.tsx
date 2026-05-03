'use client'

import { useMemo, useState } from 'react'
import { BudgetLine } from './BudgetLine'
import { RowDialog } from './RowDialog'
import { SpendingBar, type SpendingSegment } from './SpendingBar'
import type { BudgetRow, Category, Group } from '@/lib/types'
import { EXPENSE_GROUP_ORDER } from '@/lib/types'

type DialogMode =
  | { kind: 'edit'; row: BudgetRow }
  | { kind: 'create'; defaultGroup?: Group; defaultCategory?: Category }
  | null

type Props = { initialRows: BudgetRow[]; initialError: string | null }

const MAZDA_KEYS = ['mazda', 'car loan']

function isMazdaRow(item: string) {
  const lower = item.toLowerCase()
  return MAZDA_KEYS.some((k) => lower.includes(k))
}

const GROUP_DOT: Record<Group, string> = {
  Income: 'bg-sage',
  Housing: 'bg-blue-400',
  Transportation: 'bg-orange-400',
  Food: 'bg-yellow-500',
  Subscriptions: 'bg-purple-400',
  Financial: 'bg-gray-400',
  Other: 'bg-amber-700',
}

const GROUP_HEX: Record<Group, string> = {
  Income: '#7a8b6f',
  Housing: '#60a5fa',
  Transportation: '#fb923c',
  Food: '#eab308',
  Subscriptions: '#c084fc',
  Financial: '#9ca3af',
  Other: '#b45309',
}

export function Dashboard({ initialRows, initialError }: Props) {
  const [rows, setRows] = useState<BudgetRow[]>(initialRows)
  const [error] = useState<string | null>(initialError)
  const [whatIf, setWhatIf] = useState(false)
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [dialog, setDialog] = useState<DialogMode>(null)

  const incomeRows = rows.filter((r) => r.category === 'Income')
  const expenseRows = rows.filter((r) => r.category === 'Expense')
  const anticipatedRows = rows.filter((r) => r.category === 'Anticipated')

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

  const surplusNegative = totals.surplus < 0

  const spendingSegments = useMemo<SpendingSegment[]>(() => {
    const out: SpendingSegment[] = []
    for (const g of EXPENSE_GROUP_ORDER) {
      const amount = grouped[g].reduce(
        (s, r) => (whatIf && excluded.has(r.id) ? s : s + r.amount),
        0
      )
      if (amount > 0) {
        out.push({
          name: g,
          amount,
          colorVar: GROUP_HEX[g],
          kind: 'expense',
        })
      }
    }
    if (totals.surplus > 0) {
      out.push({
        name: 'Surplus',
        amount: totals.surplus,
        colorVar: '#7a8b6f',
        kind: 'surplus',
      })
    }
    return out
  }, [grouped, totals.surplus, whatIf, excluded])

  return (
    <main className="min-h-screen bg-cream">
      <header className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4 border-b border-line bg-white">
        <div className="flex items-center gap-6 min-w-0">
          <h1 className="font-serif text-lg text-ink shrink-0">
            Personal budget
          </h1>
          <div className="hidden md:flex items-center gap-5 text-sm tabular-nums">
            <Stat label="Income" value={totals.income} accent="sage" />
            <Stat
              label="Expenses"
              value={totals.expenses}
              accent="ink"
              sub={
                whatIf && excluded.size > 0
                  ? `live $${(totals.income - totals.liveSurplus).toLocaleString('en-US')}`
                  : undefined
              }
            />
            <Stat
              label="Surplus"
              value={totals.surplus}
              accent={surplusNegative ? 'terra' : 'sage'}
              big
            />
            {totals.mazda > 0 && (
              <Stat
                label="Jul 2026"
                value={totals.surplusPostMazda}
                accent="gold"
              />
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <WhatIfToggle active={whatIf} onChange={setWhatIf} />
          <button
            onClick={logout}
            className="text-xs text-muted hover:text-ink transition-colors px-2"
          >
            log out
          </button>
        </div>
      </header>

      <div className="md:hidden px-4 py-3 border-b border-line bg-white flex items-center justify-around text-sm tabular-nums">
        <Stat label="Income" value={totals.income} accent="sage" />
        <Stat label="Expenses" value={totals.expenses} accent="ink" />
        <Stat
          label="Surplus"
          value={totals.surplus}
          accent={surplusNegative ? 'terra' : 'sage'}
          big
        />
      </div>

      <SpendingBar
        income={totals.income}
        segments={spendingSegments}
        surplus={totals.surplus}
        surplusNegative={surplusNegative}
      />

      <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 auto-rows-min">
        <GroupCard
          name="Income"
          dot={GROUP_DOT.Income}
          rows={incomeRows}
          subtotal={incomeRows.reduce((s, r) => s + r.amount, 0)}
          liveSubtotal={undefined}
          onAdd={() => setDialog({ kind: 'create', defaultGroup: 'Income' })}
          renderRow={(r) => (
            <BudgetLine
              key={r.id}
              row={r}
              whatIf={whatIf}
              excluded={excluded.has(r.id)}
              onToggle={() => toggleExclude(r.id)}
              onEdit={() => setDialog({ kind: 'edit', row: r })}
            />
          )}
        />

        {EXPENSE_GROUP_ORDER.map((g) => {
          const groupRows = grouped[g]
          if (groupRows.length === 0) return null
          const live = groupRows.reduce((s, r) => s + r.amount, 0)
          const adjusted = groupRows.reduce(
            (s, r) =>
              whatIf && excluded.has(r.id) ? s : s + r.amount,
            0
          )
          return (
            <GroupCard
              key={g}
              name={g}
              dot={GROUP_DOT[g]}
              rows={groupRows}
              subtotal={adjusted}
              liveSubtotal={live !== adjusted ? live : undefined}
              onAdd={() => setDialog({ kind: 'create', defaultGroup: g })}
              renderRow={(r) => (
                <BudgetLine
                  key={r.id}
                  row={r}
                  whatIf={whatIf}
                  excluded={excluded.has(r.id)}
                  onToggle={() => toggleExclude(r.id)}
                  onEdit={() => setDialog({ kind: 'edit', row: r })}
                />
              )}
            />
          )
        })}
      </div>

      <AnticipatedSection
        rows={anticipatedRows}
        onAdd={() => setDialog({ kind: 'create', defaultCategory: 'Anticipated' })}
        onEdit={(r) => setDialog({ kind: 'edit', row: r })}
      />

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
  sub,
  big,
}: {
  label: string
  value: number
  accent: 'sage' | 'ink' | 'terra' | 'gold'
  sub?: string
  big?: boolean
}) {
  const cls =
    accent === 'sage'
      ? 'text-sage-deep'
      : accent === 'terra'
      ? 'text-terra'
      : accent === 'gold'
      ? 'text-gold'
      : 'text-ink'
  const negative = value < 0
  return (
    <div className="flex flex-col leading-tight">
      <span className="text-[9px] uppercase tracking-[0.16em] text-muted">
        {label}
      </span>
      <span className={`tabular-nums ${big ? 'font-serif text-lg' : 'text-sm'} ${cls}`}>
        {negative ? '-' : ''}${Math.abs(value).toLocaleString('en-US')}
      </span>
      {sub && <span className="text-[9px] text-muted">{sub}</span>}
    </div>
  )
}

function GroupCard({
  name,
  dot,
  rows,
  subtotal,
  liveSubtotal,
  onAdd,
  renderRow,
}: {
  name: string
  dot: string
  rows: BudgetRow[]
  subtotal: number
  liveSubtotal: number | undefined
  onAdd: () => void
  renderRow: (r: BudgetRow) => React.ReactNode
}) {
  return (
    <section className="bg-white border border-line rounded-md overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-line bg-cream">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
          <span className="text-[10px] uppercase tracking-[0.14em] text-ink font-semibold">
            {name}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-sm tabular-nums text-ink font-medium">
            ${subtotal.toLocaleString('en-US')}
          </span>
          {liveSubtotal !== undefined && (
            <span className="text-[10px] text-muted tabular-nums">
              / ${liveSubtotal.toLocaleString('en-US')}
            </span>
          )}
          <button
            onClick={onAdd}
            className="text-muted hover:text-ink transition-colors text-sm leading-none w-4 h-4 flex items-center justify-center"
            aria-label="add row"
          >
            +
          </button>
        </div>
      </div>
      <div className="py-0.5">
        {rows.map((r) => renderRow(r))}
      </div>
    </section>
  )
}

function AnticipatedSection({
  rows,
  onAdd,
  onEdit,
}: {
  rows: BudgetRow[]
  onAdd: () => void
  onEdit: (r: BudgetRow) => void
}) {
  const total = rows.reduce((s, r) => s + r.amount, 0)
  return (
    <section className="mx-3 sm:mx-4 mb-4 bg-white border border-line rounded-md overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-line bg-cream">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full bg-gold" />
          <span className="text-[10px] uppercase tracking-[0.14em] text-ink font-semibold">
            Anticipated Expenses
          </span>
          <span className="text-[9px] text-muted hidden sm:inline">
            not included in monthly totals
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {rows.length > 0 && (
            <span className="text-sm tabular-nums text-ink font-medium">
              ${total.toLocaleString('en-US')}
            </span>
          )}
          <button
            onClick={onAdd}
            className="text-muted hover:text-ink transition-colors text-sm leading-none w-4 h-4 flex items-center justify-center"
            aria-label="add anticipated expense"
          >
            +
          </button>
        </div>
      </div>
      <div className="divide-y divide-line/60">
        {rows.length === 0 ? (
          <p className="px-2.5 py-2 text-xs text-muted italic">None yet.</p>
        ) : (
          rows.map((r) => (
            <button
              key={r.id}
              onClick={() => onEdit(r)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 hover:bg-cream/60 transition-colors"
            >
              <span className="text-sm text-ink">{r.item}</span>
              <div className="flex items-center gap-3">
                {r.notes && (
                  <span className="text-xs text-muted">{r.notes}</span>
                )}
                <span className="text-sm tabular-nums text-ink">
                  ${r.amount.toLocaleString('en-US')}
                </span>
              </div>
            </button>
          ))
        )}
      </div>
    </section>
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
      className={`px-2.5 py-1 rounded-full border text-[10px] uppercase tracking-[0.14em] transition-colors ${
        active
          ? 'bg-gold/20 border-gold/40 text-gold'
          : 'bg-white border-line text-muted hover:border-ink/40'
      }`}
    >
      {active ? 'what-if on' : 'what-if'}
    </button>
  )
}
