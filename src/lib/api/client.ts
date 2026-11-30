import { clearSession, getToken, notifySessionExpired } from '@/lib/auth/session'
import { env } from '@/lib/env'
import { ApiError, apiErrorFromResponse, networkError } from './errors'
import type { Filters, ListQuery, SortBy } from './types'

/**
 * Thin typed HTTP client.
 *
 * `openapi-fetch` was evaluated and dropped: the generated Swagger does not
 * describe query parameters (`never`) nor the pagination envelope, so every
 * list call would need casts. A ~100-line wrapper keeps the boundary fully
 * typed and gives us blob downloads and error normalization in one place.
 */

export type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue | QueryValue[]>

const BASE_URL = env.apiBaseUrl.replace(/\/+$/, '')

export function toSearchParams(params: QueryParams | undefined): URLSearchParams {
  const search = new URLSearchParams()
  if (!params) return search
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === undefined || item === null || item === '') continue
        search.append(key, String(item))
      }
      continue
    }
    search.append(key, String(value))
  }
  return search
}

/** Translate a `ListQuery` into the `nestjs-paginate` parameter names. */
export function toListParams(query: ListQuery | undefined): QueryParams {
  if (!query) return {}
  const params: QueryParams = {}
  if (query.page !== undefined) params.page = query.page
  if (query.limit !== undefined) params.limit = query.limit
  if (query.search) params.search = query.search

  const sortBy: SortBy[] = query.sortBy
    ? Array.isArray(query.sortBy)
      ? query.sortBy
      : [query.sortBy]
    : []
  if (sortBy.length) params.sortBy = sortBy

  if (query.filters) {
    for (const [column, value] of Object.entries(query.filters as Filters)) {
      if (value === undefined || value === null || value === '') continue
      params[`filter.${column}`] = value
    }
  }
  return params
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: QueryParams
  /** Send the Bearer token. Defaults to true. */
  auth?: boolean
  signal?: AbortSignal
  /** What to do on a 401. Defaults to clearing the session and notifying. */
  onUnauthorized?: 'clear' | 'ignore'
  headers?: Record<string, string>
}

export interface BlobResponse {
  blob: Blob
  filename: string | null
}

function unauthorizedError(): ApiError {
  return new ApiError({
    status: 401,
    messages: ['Votre session a expiré. Veuillez vous reconnecter.'],
    kind: 'unauthorized',
  })
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    try {
      return (await response.json()) as unknown
    } catch {
      return null
    }
  }
  const text = await response.text()
  return text.length ? text : null
}

async function execute(path: string, options: RequestOptions): Promise<Response> {
  const { method = 'GET', body, query, auth = true, signal, headers = {} } = options
  const search = toSearchParams(query)
  const url = `${BASE_URL}${path}${search.size ? `?${search.toString()}` : ''}`

  const requestHeaders: Record<string, string> = { Accept: 'application/json', ...headers }
  if (body !== undefined) requestHeaders['Content-Type'] = 'application/json'

  if (auth) {
    const token = getToken()
    if (!token) {
      if (options.onUnauthorized !== 'ignore') {
        clearSession()
        notifySessionExpired()
      }
      throw unauthorizedError()
    }
    requestHeaders.Authorization = `Bearer ${token}`
  }

  try {
    return await fetch(url, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (cause) {
    throw networkError(cause)
  }
}

/** Multipart upload (Excel import). */
export async function requestMultipart<T>(
  path: string,
  formData: FormData,
  options: RequestOptions = {},
): Promise<T> {
  const token = options.auth === false ? null : getToken()
  if (options.auth !== false && !token) {
    if (options.onUnauthorized !== 'ignore') {
      clearSession()
      notifySessionExpired()
    }
    throw unauthorizedError()
  }

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
      signal: options.signal,
    })
  } catch (cause) {
    throw networkError(cause)
  }

  const payload = await parseBody(response)
  if (!response.ok) {
    const error = apiErrorFromResponse(response.status, payload, response.headers.get('retry-after'))
    if (response.status === 401) handleUnauthorized(options)
    throw error
  }
  return payload as T
}

function handleUnauthorized(options: RequestOptions): void {
  if (options.onUnauthorized === 'ignore') return
  clearSession()
  notifySessionExpired()
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await execute(path, options)
  const payload = await parseBody(response)

  if (!response.ok) {
    const error = apiErrorFromResponse(response.status, payload, response.headers.get('retry-after'))
    if (response.status === 401) handleUnauthorized(options)
    throw error
  }

  return payload as T
}

function filenameFromDisposition(disposition: string | null): string | null {
  if (!disposition) return null
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].trim())
    } catch {
      return encoded[1].trim()
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(disposition)
  return plain?.[1]?.trim() ?? null
}

export async function requestBlob(path: string, options: RequestOptions = {}): Promise<BlobResponse> {
  const response = await execute(path, { ...options, headers: { Accept: '*/*', ...options.headers } })

  if (!response.ok) {
    const payload = await parseBody(response)
    const error = apiErrorFromResponse(response.status, payload, response.headers.get('retry-after'))
    if (response.status === 401) handleUnauthorized(options)
    throw error
  }

  return {
    blob: await response.blob(),
    filename: filenameFromDisposition(response.headers.get('content-disposition')),
  }
}

/** Trigger a browser download for an authenticated blob response. */
export function saveBlob({ blob, filename }: BlobResponse, fallbackName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename ?? fallbackName
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
