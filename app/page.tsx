import { Dashboard } from '@/components/Dashboard'
import { listRows } from '@/lib/notion'

export const dynamic = 'force-dynamic'

export default async function Home() {
  let initialRows: Awaited<ReturnType<typeof listRows>> = []
  let initialError: string | null = null
  try {
    initialRows = await listRows()
  } catch (e) {
    initialError = (e as Error).message
  }
  return <Dashboard initialRows={initialRows} initialError={initialError} />
}
