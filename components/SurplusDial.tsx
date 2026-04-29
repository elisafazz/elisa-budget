'use client'

import { motion, useSpring, useTransform } from 'framer-motion'
import { useEffect } from 'react'

type Props = {
  income: number
  expenses: number
  whatIfActive: boolean
}

const SIZE = 280
const STROKE = 14
const RADIUS = (SIZE - STROKE) / 2
const CIRC = 2 * Math.PI * RADIUS

export function SurplusDial({ income, expenses, whatIfActive }: Props) {
  const surplus = income - expenses
  const ratio = income > 0 ? Math.max(0, Math.min(1, surplus / income)) : 0

  const spring = useSpring(0, { stiffness: 70, damping: 18 })
  const dashOffset = useTransform(spring, (v) => CIRC * (1 - v))
  const display = useSpring(0, { stiffness: 60, damping: 18 })

  useEffect(() => {
    spring.set(ratio)
  }, [ratio, spring])

  useEffect(() => {
    display.set(surplus)
  }, [surplus, display])

  const negative = surplus < 0

  return (
    <div className="relative flex items-center justify-center">
      <svg width={SIZE} height={SIZE} className="-rotate-90">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#e8e2d6"
          strokeWidth={STROKE}
        />
        <motion.circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={negative ? '#c46a4a' : whatIfActive ? '#c9a961' : '#7a8b6f'}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          style={{ strokeDashoffset: dashOffset }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <p className="text-xs uppercase tracking-[0.18em] text-muted mb-1">
          {whatIfActive ? 'what-if surplus' : 'monthly surplus'}
        </p>
        <SurplusNumber value={display} negative={negative} />
        <p className="text-xs text-muted mt-2">
          {income > 0
            ? `${Math.round(ratio * 100)}% of income`
            : 'no income set'}
        </p>
      </div>
    </div>
  )
}

function SurplusNumber({
  value,
  negative,
}: {
  value: ReturnType<typeof useSpring>
  negative: boolean
}) {
  const rounded = useTransform(value, (v) => Math.round(v))
  const formatted = useTransform(rounded, (v) =>
    `${v < 0 ? '-' : ''}$${Math.abs(v).toLocaleString('en-US')}`
  )
  return (
    <motion.p
      className={`font-serif text-5xl tracking-tight ${
        negative ? 'text-terra' : 'text-ink'
      }`}
    >
      {formatted}
    </motion.p>
  )
}
