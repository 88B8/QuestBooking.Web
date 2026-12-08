import type { Page } from './models'

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  token?: string
  body?: unknown
  etag?: string
  signal?: AbortSignal
}

const explanations: Record<string, string> = {
  invalid_request: 'Проверьте заполнение полей и попробуйте ещё раз',
  invalid_credentials: 'Проверьте логин и пароль',
  unauthenticated: 'Срок входа истёк. Войдите снова',
  forbidden: 'У вашей учётной записи нет доступа к этому действию',
  not_found: 'Запись недоступна или была удалена',
  login_conflict: 'Этот логин уже занят',
  email_conflict: 'Эта почта уже используется',
  name_conflict: 'Запись с таким названием уже есть',
  invalid_player_count: 'Число игроков не подходит для этого квеста',
  session_already_booked: 'Этот сеанс уже забронировали. Выберите другое время',
  session_not_available: 'Этот сеанс больше недоступен. Выберите другое время',
  session_start_conflict: 'У квеста уже есть сеанс на это время',
  booking_id_conflict: 'Эта заявка уже использована. Выберите сеанс повторно',
  booking_status_conflict: 'Действие сейчас недоступно для этой брони',
  resource_in_use: 'Запись связана с действующими квестами, сеансами или бронями',
  etag_mismatch: 'Запись уже изменили. Загрузите актуальную версию перед сохранением',
  rate_limit_exceeded: 'Слишком много попыток. Попробуйте чуть позже',
  transaction_retry_exhausted: 'Сервис занят. Повторите попытку',
  database_unavailable: 'Сервис временно недоступен',
}

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, public readonly operationId?: string) {
    super(explanations[code] ?? (status >= 500 ? 'Сервис временно недоступен' : 'Запрос не удалось выполнить'))
    this.name = 'ApiError'
  }
}

export function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message :
    error instanceof Error ? error.message : 'Не удалось выполнить действие'
}

export async function request<T>(path: string, options: Options = {}): Promise<{ data: T; etag: string | null }> {
  const { token, body, method = 'GET', signal, etag } = options
  const headers = new Headers({ Accept: 'application/json' })
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  if (etag) headers.set('If-Match', etag)

  let response: Response
  try {
    response = await fetch('/api/v1' + path, {
      method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(503, 'database_unavailable')
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => null) as { code?: string; operationId?: string } | null
    if (response.status === 401 && token) {
      window.dispatchEvent(new CustomEvent('questbooking:session-expired', { detail: token }))
    }
    throw new ApiError(response.status, problem?.code ?? '', problem?.operationId)
  }

  if (response.status === 204) return { data: undefined as T, etag: response.headers.get('ETag') }
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new ApiError(503, 'database_unavailable')
  }
  return { data: await response.json() as T, etag: response.headers.get('ETag') }
}

export async function api<T>(path: string, options?: Options): Promise<T> {
  return (await request<T>(path, options)).data
}

export function query(values: Record<string, string | number | null | undefined>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value !== '' && value !== undefined && value !== null) params.set(key, String(value))
  }
  return params.size ? '?' + params.toString() : ''
}

export async function listAll<T>(path: string, options?: Options): Promise<T[]> {
  const rows: T[] = []
  let cursor: string | null = null
  do {
    const page: Page<T> = await api(path + query({ limit: 100, cursor }), options)
    rows.push(...page.items)
    cursor = page.nextCursor
  } while (cursor)
  return rows
}
