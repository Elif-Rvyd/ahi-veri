import { useCallback, useState } from 'react'

export type Cell = string | number | boolean | null
export type Field = { field: string; label: string }
export type Table = { name: string; title: string; columns: Field[]; rows: Cell[][] }
export type Data = {
  values: (Field & { value: Cell })[]
  tables: Table[]
  hidden: string[]
  missing: string[]
  fetchedAt: string
}

export function useData(url: string) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(url)
      const body = await res.json().catch(() => null)
      if (res.ok && body) {
        setData(body)
        setError('')
      } else {
        setError(body?.error ?? "API'ye ulaşılamadı. API'nin çalıştığını kontrol edip yeniden deneyin.")
      }
    } catch {
      setError("API'ye ulaşılamadı. API'nin çalıştığını kontrol edip yeniden deneyin.")
    } finally {
      setLoading(false)
    }
  }, [url])

  return { data, error, loading, load }
}
