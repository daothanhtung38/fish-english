export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>
  constructor(status: number, body: { message?: string; code?: string; fields?: Record<string, string> }) {
    super(body.message || 'Không thể hoàn thành yêu cầu. Vui lòng thử lại.')
    this.status = status
    this.code = body.code || 'HTTP_ERROR'
    this.fields = body.fields || {}
  }
}

let csrf: { token: string; headerName: string } | undefined
export function clearCsrf() {
  csrf = undefined
}

async function getCsrf() {
  if (!csrf) {
    if (!navigator.onLine) throw new ApiError(0, { message: 'Mất kết nối. Hãy thử lại khi có mạng.' })
    const res = await fetch('/api/v1/auth/csrf', { credentials: 'same-origin', cache: 'no-store' })
    if (!res.ok) throw new ApiError(res.status, { message: 'Không thể tạo phiên. Vui lòng thử lại.' })
    csrf = await res.json()
  }
  return csrf!
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const method = init.method || 'GET'
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const c = await getCsrf()
    headers.set(c.headerName, c.token)
  }
  if (init.body && !(init.body instanceof URLSearchParams)) headers.set('Content-Type', 'application/json')
  let res: Response
  try {
    res = await fetch('/api/v1' + path, { ...init, headers, credentials: 'same-origin', cache: 'no-store' })
  } catch {
    throw new ApiError(0, { message: 'Chưa kết nối được với Fish English. Hãy kiểm tra kết nối và thử lại.' })
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    if (res.status === 401 && path !== '/me' && !path.startsWith('/auth/'))
      window.dispatchEvent(new Event('luma:unauthorized'))
    if (res.status === 403) clearCsrf()
    throw new ApiError(res.status, body)
  }
  if (res.status === 204) return undefined as T
  if (res.status === 202) {
    const body = await res.text()
    return body ? JSON.parse(body) : (undefined as T)
  }
  return res.json()
}
