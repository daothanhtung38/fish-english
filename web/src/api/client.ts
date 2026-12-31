import axios, { AxiosError, AxiosHeaders, type AxiosRequestConfig } from 'axios'
import { useSessionStore } from '../stores/sessionStore'

type ErrorBody = {
  message?: string
  code?: string
  fields?: Record<string, string>
}

export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>
  constructor(status: number, body: ErrorBody) {
    super(body.message || 'Không thể hoàn thành yêu cầu. Vui lòng thử lại.')
    this.status = status
    this.code = body.code || 'HTTP_ERROR'
    this.fields = body.fields || {}
  }
}

type CsrfToken = { token: string; headerName: string }

let csrf: CsrfToken | undefined
export function clearCsrf() {
  csrf = undefined
}

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

export const http = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    'Cache-Control': 'no-cache',
  },
})

async function getCsrf(): Promise<CsrfToken> {
  if (!csrf) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new ApiError(0, { message: 'Mất kết nối. Hãy thử lại khi có mạng.' })
    }
    try {
      const res = await http.get<CsrfToken>('/auth/csrf', {
        headers: { 'Cache-Control': 'no-store' },
      })
      csrf = res.data
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      throw new ApiError(status, { message: 'Không thể tạo phiên. Vui lòng thử lại.' })
    }
  }
  return csrf
}

http.interceptors.request.use(async (config) => {
  const method = (config.method || 'GET').toUpperCase()
  const headers = AxiosHeaders.from(config.headers)

  if (!safeMethods.has(method)) {
    const token = await getCsrf()
    headers.set(token.headerName, token.token)
  }

  if (
    config.data !== undefined &&
    !(config.data instanceof URLSearchParams) &&
    !(config.data instanceof FormData)
  ) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
  }

  config.headers = headers
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof ApiError) {
      return Promise.reject(error)
    }
    if (axios.isCancel(error)) {
      return Promise.reject(error)
    }
    if (error instanceof AxiosError && error.response) {
      const status = error.response.status
      const raw = error.response.data
      const body: ErrorBody =
        typeof raw === 'object' && raw !== null
          ? (raw as ErrorBody)
          : typeof raw === 'string' && raw.startsWith('{')
            ? (JSON.parse(raw) as ErrorBody)
            : {}
      const reqPath = error.config?.url || ''
      if (status === 401 && reqPath !== '/me' && !reqPath.startsWith('/auth/')) {
        useSessionStore.getState().markExpired()
        window.dispatchEvent(new Event('luma:unauthorized'))
      }
      if (status === 403) {
        clearCsrf()
      }
      return Promise.reject(new ApiError(status, body))
    }
    return Promise.reject(
      new ApiError(0, { message: 'Chưa kết nối được với Fish English. Hãy kiểm tra kết nối và thử lại.' }),
    )
  },
)

export type ApiRequestConfig = Omit<AxiosRequestConfig, 'url' | 'baseURL'> & {
  body?: unknown
  keepalive?: boolean
}

export async function api<T>(path: string, config: ApiRequestConfig = {}): Promise<T> {
  const { body, keepalive, data, headers, ...rest } = config
  const payload = data !== undefined ? data : body
  const normalizedHeaders = headers instanceof Headers ? Object.fromEntries(headers.entries()) : headers

  const requestConfig: AxiosRequestConfig = {
    ...rest,
    url: path,
    data: payload,
    headers: normalizedHeaders,
    ...(keepalive ? { adapter: 'fetch', fetchOptions: { keepalive: true, cache: 'no-store' } } : {}),
  }

  const response = await http.request<T>(requestConfig)
  if (response.status === 204) return undefined as T
  if (response.status === 202 && (response.data === '' || response.data === undefined)) {
    return undefined as T
  }
  return response.data
}
