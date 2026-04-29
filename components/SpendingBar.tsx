'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

export type SpendingSegment = {
  name: string
  amount: number
  colorVar: string
  kind: 'expense' | 'surplus'
}

type Props = {
  income: number
  segments: SpendingSegment[]
  surplus: number
  surplusNegative: boolean
}

const SIZE = 220
const STROKE = 36
const RADIUS = (SIZE - STROKE) / 2
const CIRC = 2 * Math.PI * RADIUS

export function SpendingBar({ income, segments, surplus, surplusNegative }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)
  if (income <= 0) return null
  const visible = segments.filter((s) => s.amount > 0)

  let cumulative = 0
  const arcs = visible.map((s) => {
    const fraction = s.amount / income
    const length = CIRC * fraction
    const arc = {
      ...s,
      length,
      offset: cumulative,
    }
    cumulative += length
    return arc
  })

  const centerLabel = hovered
    ? visible.find((s) => s.name === hovered)
    : { name: surplusNegative ? 'Deficit' : 'Surplus', amount: Math.abs(surplus), kind: 'surplus' as const, colorVar: surplusNegative ? '#c46a4a' : '#7a8b6f' }

  return (
    <div className="px-4 sm:px-6 py-3 border-b border-line bg-white flex items-center gap-5">
      <div
        className="relative shrink-0"
        style={{ width: SIZE, height: SIZE }}
        onMouseLeave={() => setHovered(null)}
      >
        <svg width={SIZE} height={SIZE} className="-rotate-90">
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#f3eee2"
            strokeWidth={STROKE}
          />
          {arcs.map((a) => (
            <motion.circle
              key={a.name + a.kind}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={a.colorVar}
              strokeWidth={STROKE}
              strokeLinecap="butt"
              initial={false}
              animate={{
                strokeDasharray: `${a.length} ${CIRC - a.length}`,
                strokeDashoffset: -a.offset,
                opacity: a.kind === 'surplus' ? 0.7 : hovered && hovered !== a.name ? 0.45 : 1,
              }}
              transition={{ type: 'spring', stiffness: 80, damping: 18 }}
              onMouseEnter={() => setHovered(a.name)}
              style={{ cursor: 'pointer' }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={centerLabel?.name ?? 'empty'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
            >
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                {centerLabel?.name ?? ''}
              </p>
              <p
                className={`font-serif text-3xl tabular-nums leading-tight mt-0.5 ${
                  centerLabel?.kind === 'surplus'
                    ? surplusNegative && centerLabel.name !== 'Surplus' && hovered === null
                      ? 'text-terra'
                      : 'text-ink'
                    : 'text-ink'
                }`}
              >
                ${(centerLabel?.amount ?? 0).toLocaleString('en-US')}
              </p>
              <p className="text-[10px] text-muted tabular-nums mt-0.5">
                {centerLabel
                  ? `${Math.round((centerLabel.amount / income) * 100)}% of income`
                  : ''}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1">
        {visible.map((s) => {
          const pct = (s.amount / income) * 100
          const active = hovered === s.name
          return (
            <button
              key={s.name + s.kind + 'legend'}
              onMouseEnter={() => setHovered(s.name)}
              onMouseLeave={() => setHovered(null)}
              className={`flex items-center justify-between gap-2 text-[11px] py-0.5 px-1 rounded transition-colors ${
                active ? 'bg-cream' : ''
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: s.colorVar, opacity: s.kind === 'surplus' ? 0.7 : 1 }}
                />
                <span className="uppercase tracking-[0.1em] text-muted truncate">
                  {s.name}
                </span>
              </span>
              <span className="text-ink tabular-nums shrink-0">
                {pct < 1 ? '<1' : Math.round(pct)}%
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
