import { useEffect, useRef, useState } from 'react'
import { api, messageOf, query } from './client'
import type { Page } from './models'

export function useRemote<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ load: typeof load; revision: number; data?: T; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ load, revision, data })
    }, error => {
      if (!controller.signal.aborted) setState({ load, revision, error: messageOf(error) })
    })
    return () => controller.abort()
  }, [load, revision])

  const current = state?.load === load && state.revision === revision ? state : undefined
  return { data: current?.data, error: current?.error, loading: !current, refresh: () => setRevision(x => x + 1) }
}

export function usePage<T>(path: string, search: Record<string, string | number | null | undefined>, token?: string) {
  const suffix = query(search)
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ path: string; suffix: string; revision: number; token?: string; page?: Page<T>; error?: string }>()
  const controller = useRef<AbortController | null>(null)
  const [more, setMore] = useState(false)

  useEffect(() => {
    const initial = new AbortController()
    void api<Page<T>>(path + suffix, { token, signal: initial.signal }).then(page => {
      if (!initial.signal.aborted) setState({ path, suffix, revision, token, page })
    }, error => {
      if (!initial.signal.aborted) setState({ path, suffix, revision, token, error: messageOf(error) })
    })
    return () => {
      initial.abort()
      controller.current?.abort()
      controller.current = null
    }
  }, [path, suffix, revision, token])

  const current = state?.path === path && state.suffix === suffix &&
    state.revision === revision && state.token === token ? state : undefined

  async function loadMore() {
    if (!current?.page?.nextCursor || controller.current) return
    const next = new AbortController()
    controller.current = next
    setMore(true)
    const params = new URLSearchParams(suffix)
    params.set('cursor', current.page.nextCursor)
    try {
      const loaded = await api<Page<T>>(path + '?' + params, { token, signal: next.signal })
      if (!next.signal.aborted) {
        const previous = current.page.items
        setState({ ...current, error: undefined, page: { items: [...previous, ...loaded.items], nextCursor: loaded.nextCursor } })
      }
    } catch (error) {
      if (!next.signal.aborted) setState({ ...current, error: messageOf(error) })
    } finally {
      if (controller.current === next) {
        controller.current = null
        setMore(false)
      }
    }
  }

  return {
    items: current?.page?.items ?? [],
    hasMore: Boolean(current?.page?.nextCursor),
    loading: !current,
    more: more && controller.current !== null,
    error: current?.error,
    loadMore,
    refresh: () => setRevision(x => x + 1),
  }
}
