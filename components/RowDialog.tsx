'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { BudgetRow, Category, Group } from '@/lib/types'
import { EXPENSE_GROUP_ORDER } from '@/lib/types'

type Mode =
  | { kind: 'edit'; row: BudgetRow }
  | { kind: 'create'; defaultGroup?: Group; defaultCategory?: Category }
  | null

type Props = {
  mode: Mode
  onClose: () => void
  onSaved: (row: BudgetRow) => void
  onDeleted: (id: string) => void
}

export function RowDialog({ mode, onClose, onSaved, onDeleted }: Props) {
  const [item, setItem] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<Category>('Expense')
  const [group, setGroup] = useState<Group | ''>('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!mode) return
    setError(null)
    setBusy(false)
    if (mode.kind === 'edit') {
      setItem(mode.row.item)
      setAmount(String(mode.row.amount))
      setCategory(mode.row.category)
      setGroup(mode.row.group ?? '')
      setNotes(mode.row.notes)
    } else {
      setItem('')
      setAmount('')
      setCategory(mode.defaultCategory ?? 'Expense')
      setGroup(mode.defaultGroup ?? '')
      setNotes('')
    }
  }, [mode])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!mode) return
    setBusy(true)
    setError(null)
    const payload = {
      item: item.trim(),
      amount: Number(amount),
      category,
      notes,
      group: group === '' ? null : group,
    }
    const url =
      mode.kind === 'edit' ? `/api/budget/${mode.row.id}` : '/api/budget'
    const method = mode.kind === 'edit' ? 'PATCH' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      const { row } = (await res.json()) as { row: BudgetRow }
      onSaved(row)
      onClose()
    } else {
      const body = await res.json().catch(() => ({}))
      setError(body.error || 'save failed')
      setBusy(false)
    }
  }

  async function remove() {
    if (!mode || mode.kind !== 'edit') return
    if (!confirm(`Delete "${mode.row.item}"?`)) return
    setBusy(true)
    setError(null)
    const res = await fetch(`/api/budget/${mode.row.id}`, { method: 'DELETE' })
    if (res.ok) {
      onDeleted(mode.row.id)
      onClose()
    } else {
      const body = await res.json().catch(() => ({}))
      setError(body.error || 'delete failed')
      setBusy(false)
    }
  }

  const groupOptions: Array<{ value: '' | Group; label: string }> = [
    { value: '', label: '(no group)' },
    ...(category === 'Income'
      ? ([{ value: 'Income', label: 'Income' }] as const)
      : EXPENSE_GROUP_ORDER.map((g) => ({ value: g, label: g }))),
  ]

  return (
    <AnimatePresence>
      {mode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-ink/40 backdrop-blur-sm z-50 flex items-center justify-center px-4"
        >
          <motion.form
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={save}
            className="w-full max-w-md bg-cream rounded-2xl p-7 shadow-xl border border-line"
          >
            <h2 className="font-serif text-2xl text-ink mb-5">
              {mode.kind === 'edit' ? 'Edit row' : 'Add row'}
            </h2>

            <label className="block text-xs uppercase tracking-[0.16em] text-muted mb-2">
              Item
            </label>
            <input
              value={item}
              onChange={(e) => setItem(e.target.value)}
              required
              className="w-full px-4 py-2.5 bg-white border border-line rounded-lg text-ink mb-4 focus:outline-none focus:border-sage"
            />

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.16em] text-muted mb-2">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-white border border-line rounded-lg text-ink focus:outline-none focus:border-sage"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.16em] text-muted mb-2">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const c = e.target.value as Category
                    setCategory(c)
                    if (c === 'Income') setGroup('Income')
                    else if (c === 'Anticipated') setGroup('')
                    else if (group === 'Income') setGroup('')
                  }}
                  className="w-full px-4 py-2.5 bg-white border border-line rounded-lg text-ink focus:outline-none focus:border-sage"
                >
                  <option value="Expense">Expense</option>
                  <option value="Income">Income</option>
                  <option value="Anticipated">Anticipated</option>
                </select>
              </div>
            </div>

            {category !== 'Anticipated' && (
              <>
                <label className="block text-xs uppercase tracking-[0.16em] text-muted mb-2">
                  Group
                </label>
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value as Group | '')}
                  className="w-full px-4 py-2.5 bg-white border border-line rounded-lg text-ink mb-4 focus:outline-none focus:border-sage"
                >
                  {groupOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </>
            )}

            <label className="block text-xs uppercase tracking-[0.16em] text-muted mb-2">
              {category === 'Anticipated' ? 'Due date' : 'Notes'}
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2.5 bg-white border border-line rounded-lg text-ink mb-5 focus:outline-none focus:border-sage"
            />

            {error && <p className="text-sm text-terra mb-3">{error}</p>}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-2.5 rounded-lg bg-ink text-cream font-medium hover:bg-sage-deep transition-colors disabled:opacity-50"
              >
                {busy ? 'saving...' : 'save'}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="px-4 py-2.5 rounded-lg border border-line text-ink hover:bg-white transition-colors disabled:opacity-50"
              >
                cancel
              </button>
              {mode.kind === 'edit' && (
                <button
                  type="button"
                  onClick={remove}
                  disabled={busy}
                  className="px-4 py-2.5 rounded-lg text-terra hover:bg-terra/10 transition-colors disabled:opacity-50"
                >
                  delete
                </button>
              )}
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
