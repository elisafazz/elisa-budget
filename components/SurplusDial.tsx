'use client'

import { motion, useSpring, useTransform } from 'framer-motion'
import { useEffect } from 'react'

type Props = {
  income: number
  expenses: number
  whatIfActive: boolean
  size?: number
}

const STROKE = 12
export function SurplusDial({ income, expenses, whatIfActive, size = 200 }: Props) {
  const radius = (size - STROKE) / 2
  const circ = 2 * Math.PI * radius
  const surplus = income - expenses
  const ratio = income > 0 ? Math.max(0, Math.min(1, surplus / income)) : 0

  const spring = useSpring(0, { stiffness: 70, damping: 18 })
  const dashOffset = useTransform(spring, (v) => circ * (1 - v))
  const display = useSpring(0, { stiffness: 60, damping: 18 })

  useEffect(() => {
    spring.set(ratio)
  }, [ratio, spring])

  useEffect(() => {
    display.set(surplus)
  }, [surplus, display])

  const negative = surplus < 0

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e8e2d6"
          strokeWidth={STROKE}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={negative ? '#c46a4a' : whatIfActive ? '#c9a961' : '#7a8b6f'}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={circ}
          style={{ strokeDashoffset: dashOffset }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <p className="text-[10px] uppercase tracking-[0.18em] text-muted mb-1">
          {whatIfActive ? 'what-if' : 'surplus'}
        </p>
        <SurplusNumber value={display} negative={negative} small={size < 220} />
        <p className="text-[10px] text-muted mt-1">
          {income > 0 ? `${Math.round(ratio * 100)}% of income` : ''}
        </p>
      </div>
    </div>
  )
}

function SurplusNumber({
  value,
  negative,
  small,
}: {
  value: ReturnType<typeof useSpring>
  negative: boolean
  small: boolean
}) {
  const rounded = useTransform(value, (v) => Math.round(v))
  const formatted = useTransform(rounded, (v) =>
    `${v < 0 ? '-' : ''}$${Math.abs(v).toLocaleString('en-US')}`
  )
  return (
    <motion.p
      className={`font-serif tracking-tight ${
        small ? 'text-3xl' : 'text-4xl'
      } ${negative ? 'text-terra' : 'text-ink'}`}
    >
      {formatted}
    </motion.p>
  )
}
