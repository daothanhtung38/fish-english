import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api, ApiError, clearCsrf } from './client'
const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
beforeEach(() => clearCsrf())
describe('session API client', () => {
  it('loads a CSRF token before a write and uses same-origin cookies', async () => {
    const fetcher = vi
      .spyOn(window, 'fetch')
      .mockResolvedValueOnce(response({ token: 'masked-csrf', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(response({ id: '1' }))
    await api('/auth/register', { method: 'POST', body: '{}' })
    expect(fetcher).toHaveBeenCalledTimes(2)
    const [url, options] = fetcher.mock.calls[1]
    expect(url).toBe('/api/v1/auth/register')
    expect(options?.credentials).toBe('same-origin')
    expect(new Headers(options?.headers).get('X-CSRF-TOKEN')).toBe('masked-csrf')
  })
  it('does not emit session-expiry events for a failed login', async () => {
    vi.spyOn(window, 'fetch')
      .mockResolvedValueOnce(response({ token: 'x', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(response({ code: 'INVALID_CREDENTIALS', message: 'Sai thông tin' }, 401))
    const listener = vi.fn()
    window.addEventListener('luma:unauthorized', listener)
    await expect(api('/auth/login', { method: 'POST', body: new URLSearchParams() })).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(listener).not.toHaveBeenCalled()
    window.removeEventListener('luma:unauthorized', listener)
  })
  it('notifies the app if a protected write loses its session', async () => {
    vi.spyOn(window, 'fetch')
      .mockResolvedValueOnce(response({ token: 'x', headerName: 'X-CSRF-TOKEN' }))
      .mockResolvedValueOnce(response({ message: 'Phiên đã hết' }, 401))
    const listener = vi.fn()
    window.addEventListener('luma:unauthorized', listener)
    await expect(api('/me/preferences', { method: 'PATCH', body: '{}' })).rejects.toMatchObject({
      status: 401,
    })
    expect(listener).toHaveBeenCalledOnce()
    window.removeEventListener('luma:unauthorized', listener)
  })
})
