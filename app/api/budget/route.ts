import { NextResponse } from 'next/server'
import { listRows, createRow } from '@/lib/notion'
import type { Category, Group } from '@/lib/types'
import { GROUPS } from '@/lib/types'

export const dynamic = 'force-dynamic'

function asGroup(v: unknown): Group | null | undefined {
  if (v === undefined) return undefined
  if (v === null || v === '') return null
  return (GROUPS as string[]).includes(String(v)) ? (v as Group) : null
}

export async function GET() {
  try {
    const rows = await listRows()
    return NextResponse.json({ rows })
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      item?: unknown
      category?: unknown
      amount?: unknown
      notes?: unknown
      group?: unknown
    }
    const item = String(body.item ?? '').trim()
    const category =
      body.category === 'Income' ? 'Income' : ('Expense' as Category)
    const amount = Number(body.amount)
    const notes = body.notes ? String(body.notes) : undefined
    const group = asGroup(body.group) ?? null
    if (!item || !Number.isFinite(amount) || amount < 0) {
      return NextResponse.json(
        { error: 'Item and non-negative amount required' },
        { status: 400 }
      )
    }
    const row = await createRow({ item, category, amount, notes, group })
    return NextResponse.json({ row })
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 500 }
    )
  }
}
