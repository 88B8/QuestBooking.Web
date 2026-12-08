const pending = new Map<string, string>()

export function reservationKey(userId: string, sessionId: string, playerCount: number) {
  const storageKey = 'questbooking:reservation:' + [userId, sessionId, playerCount].join(':')
  let id = pending.get(storageKey)
  if (!id) {
    try { id = sessionStorage.getItem(storageKey) ?? undefined } catch { /* Memory is enough for in-page retries. */ }
  }
  id ??= crypto.randomUUID()
  pending.set(storageKey, id)
  try { sessionStorage.setItem(storageKey, id) } catch { /* The key remains in memory. */ }

  return {
    id,
    forget() {
      pending.delete(storageKey)
      try { sessionStorage.removeItem(storageKey) } catch { /* Optional storage. */ }
    },
  }
}
