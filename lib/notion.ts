import type { BudgetRow, Category, Group } from './types'
import { GROUPS } from './types'

const NOTION_VERSION = '2025-09-03'

function token() {
  const t = process.env.NOTION_TOKEN
  if (!t) throw new Error('NOTION_TOKEN missing')
  return t
}
function dataSourceId() {
  const id = process.env.NOTION_DATABASE_ID
  if (!id) throw new Error('NOTION_DATABASE_ID missing')
  return id
}

async function notionFetch(path: string, init: RequestInit = {}) {
  const res = await fetch(`https://api.notion.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Notion ${res.status}: ${body}`)
  }
  return res.json()
}

type NotionPage = {
  id: string
  properties: {
    Item?: { title?: Array<{ plain_text: string }> }
    Category?: { select?: { name: string } | null }
    Amount?: { number?: number | null }
    Notes?: { rich_text?: Array<{ plain_text: string }> }
    Group?: { select?: { name: string } | null }
  }
}

function pageToRow(page: NotionPage): BudgetRow {
  const titleArr = page.properties.Item?.title ?? []
  const notesArr = page.properties.Notes?.rich_text ?? []
  const categoryName = page.properties.Category?.select?.name
  const category: Category =
    categoryName === 'Income'
      ? 'Income'
      : categoryName === 'Anticipated'
      ? 'Anticipated'
      : 'Expense'
  const groupName = page.properties.Group?.select?.name
  const group: Group | null =
    groupName && (GROUPS as string[]).includes(groupName)
      ? (groupName as Group)
      : null
  return {
    id: page.id,
    item: titleArr.map((t) => t.plain_text).join('') || '(untitled)',
    category,
    amount: page.properties.Amount?.number ?? 0,
    notes: notesArr.map((t) => t.plain_text).join(''),
    group,
  }
}

export async function listRows(): Promise<BudgetRow[]> {
  const rows: BudgetRow[] = []
  let cursor: string | undefined
  do {
    const body: Record<string, unknown> = { page_size: 100 }
    if (cursor) body.start_cursor = cursor
    const res = await notionFetch(`/data_sources/${dataSourceId()}/query`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    for (const r of res.results as NotionPage[]) rows.push(pageToRow(r))
    cursor = res.has_more ? res.next_cursor : undefined
  } while (cursor)
  return rows
}

export async function createRow(input: {
  item: string
  category: Category
  amount: number
  notes?: string
  group?: Group | null
}): Promise<BudgetRow> {
  const properties: Record<string, unknown> = {
    Item: { title: [{ text: { content: input.item } }] },
    Category: { select: { name: input.category } },
    Amount: { number: input.amount },
  }
  if (input.notes) {
    properties.Notes = { rich_text: [{ text: { content: input.notes } }] }
  }
  if (input.group) {
    properties.Group = { select: { name: input.group } }
  }
  const page = await notionFetch('/pages', {
    method: 'POST',
    body: JSON.stringify({
      parent: { type: 'data_source_id', data_source_id: dataSourceId() },
      properties,
    }),
  })
  return pageToRow(page as NotionPage)
}

export async function updateRow(
  id: string,
  patch: {
    item?: string
    amount?: number
    notes?: string
    category?: Category
    group?: Group | null
  }
): Promise<BudgetRow> {
  const properties: Record<string, unknown> = {}
  if (patch.item !== undefined) {
    properties.Item = { title: [{ text: { content: patch.item } }] }
  }
  if (patch.amount !== undefined) {
    properties.Amount = { number: patch.amount }
  }
  if (patch.notes !== undefined) {
    properties.Notes = { rich_text: [{ text: { content: patch.notes } }] }
  }
  if (patch.category !== undefined) {
    properties.Category = { select: { name: patch.category } }
  }
  if (patch.group !== undefined) {
    properties.Group =
      patch.group === null ? { select: null } : { select: { name: patch.group } }
  }
  const page = await notionFetch(`/pages/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ properties }),
  })
  return pageToRow(page as NotionPage)
}

export async function deleteRow(id: string): Promise<void> {
  await notionFetch(`/pages/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ archived: true }),
  })
}
