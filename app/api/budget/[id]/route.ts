import { NextResponse } from 'next/server'
import { updateRow, deleteRow } from '@/lib/notion'
import type { Category, Group } from '@/lib/types'
import { GROUPS } from '@/lib/types'

export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

function asGroup(v: unknown): Group | null | undefined {
  if (v === undefined) return undefined
  if (v === null || v === '') return null
  return (GROUPS as string[]).includes(String(v)) ? (v as Group) : null
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params
    const body = (await req.json()) as {
      item?: unknown
      amount?: unknown
      notes?: unknown
      category?: unknown
      group?: unknown
    }
    const patch: {
      item?: string
      amount?: number
      notes?: string
      category?: Category
      group?: Group | null
    } = {}
    if (body.item !== undefined) patch.item = String(body.item)
    if (body.amount !== undefined) {
      const n = Number(body.amount)
      if (!Number.isFinite(n) || n < 0) {
        return NextResponse.json({ error: 'Bad amount' }, { status: 400 })
      }
      patch.amount = n
    }
    if (body.notes !== undefined) patch.notes = String(body.notes)
    if (body.category !== undefined) {
      patch.category = body.category === 'Income' ? 'Income' : 'Expense'
    }
    const g = asGroup(body.group)
    if (g !== undefined) patch.group = g
    const row = await updateRow(id, patch)
    return NextResponse.json({ row })
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params
    await deleteRow(id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 500 }
    )
  }
}
