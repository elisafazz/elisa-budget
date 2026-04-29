#!/usr/bin/env node
// One-shot: add Group property, categorize rows, add new subscriptions, archive Streaming row.
// Reads NOTION_TOKEN + NOTION_DATABASE_ID from .env.local.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
for (const line of readFileSync(join(root, '.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/)
  if (m) process.env[m[1]] = m[2]
}

const TOKEN = process.env.NOTION_TOKEN
const DS = process.env.NOTION_DATABASE_ID
const VERSION = '2025-09-03'

async function notion(path, init = {}) {
  const res = await fetch(`https://api.notion.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Notion-Version': VERSION,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`${res.status} ${path}: ${text}`)
  return text ? JSON.parse(text) : {}
}

const GROUPS = [
  { name: 'Income', color: 'green' },
  { name: 'Housing', color: 'blue' },
  { name: 'Transportation', color: 'orange' },
  { name: 'Food', color: 'yellow' },
  { name: 'Subscriptions', color: 'purple' },
  { name: 'Financial', color: 'gray' },
  { name: 'Other', color: 'brown' },
]

const ROW_GROUPS = {
  Income: 'Income',
  Rent: 'Housing',
  Food: 'Food',
  Mazda: 'Transportation',
  'Car insurance': 'Transportation',
  Gas: 'Transportation',
  'Car registration': 'Transportation',
  'Credit card fees': 'Financial',
  Claude: 'Subscriptions',
  iPhone: 'Subscriptions',
}

const RENAME = { Claude: 'Claude / Codex' }
const ARCHIVE = ['Streaming / subscriptions']
const NEW_SUBS = [
  { item: 'Apple TV', amount: 13 },
  { item: 'Dropbox', amount: 15 },
  { item: 'Spotify', amount: 7 },
  { item: 'Other subscriptions', amount: 10 },
]

async function ensureGroupProperty() {
  console.log('Checking for Group property...')
  const ds = await notion(`/data_sources/${DS}`)
  if (ds.properties?.Group?.type === 'select') {
    console.log('  Group property already exists.')
    return
  }
  console.log('  Adding Group property...')
  await notion(`/data_sources/${DS}`, {
    method: 'PATCH',
    body: JSON.stringify({
      properties: {
        Group: { select: { options: GROUPS } },
      },
    }),
  })
  console.log('  Done.')
}

async function listRows() {
  const rows = []
  let cursor
  do {
    const body = { page_size: 100 }
    if (cursor) body.start_cursor = cursor
    const res = await notion(`/data_sources/${DS}/query`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    rows.push(...res.results)
    cursor = res.has_more ? res.next_cursor : undefined
  } while (cursor)
  return rows
}

function rowItem(r) {
  return (r.properties.Item?.title || []).map((t) => t.plain_text).join('')
}

async function categorize(rows) {
  for (const r of rows) {
    const name = rowItem(r)
    const group = ROW_GROUPS[name]
    const newName = RENAME[name]
    if (!group && !newName) continue
    const props = {}
    if (group) props.Group = { select: { name: group } }
    if (newName) props.Item = { title: [{ text: { content: newName } }] }
    console.log(`  ${name} -> group=${group || '(unchanged)'}${newName ? ` rename=${newName}` : ''}`)
    await notion(`/pages/${r.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ properties: props }),
    })
  }
}

async function archiveOld(rows) {
  for (const r of rows) {
    const name = rowItem(r)
    if (!ARCHIVE.includes(name)) continue
    console.log(`  archiving "${name}"`)
    await notion(`/pages/${r.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ archived: true }),
    })
  }
}

async function addNewSubs() {
  for (const { item, amount } of NEW_SUBS) {
    console.log(`  + ${item} $${amount}`)
    await notion('/pages', {
      method: 'POST',
      body: JSON.stringify({
        parent: { type: 'data_source_id', data_source_id: DS },
        properties: {
          Item: { title: [{ text: { content: item } }] },
          Category: { select: { name: 'Expense' } },
          Amount: { number: amount },
          Group: { select: { name: 'Subscriptions' } },
        },
      }),
    })
  }
}

;(async () => {
  await ensureGroupProperty()
  const rows = await listRows()
  console.log(`\nFound ${rows.length} active rows.`)
  console.log('\nCategorizing existing rows...')
  await categorize(rows)
  console.log('\nArchiving replaced rows...')
  await archiveOld(rows)
  console.log('\nAdding new subscription rows...')
  await addNewSubs()
  console.log('\nDone.')
})().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
