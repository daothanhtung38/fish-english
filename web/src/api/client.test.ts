import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { api, ApiError, clearCsrf, http } from './client'
import { useSessionStore } from '../stores/sessionStore'

const originalAdapter = http.defaults.adapter

function makeResponse<T>(config: InternalAxiosRequestConfig, data: T, status = 200) {
  return {
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: new AxiosHeaders({ 'Content-Type': 'application/json' }),
    config,
  }
}

function makeError(config: InternalAxiosRequestConfig, data: unknown, status: number) {
  return new AxiosError(
    'Request failed',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    makeResponse(config, data, status),
  )
}

beforeEach(() => {
  clearCsrf()
  useSessionStore.getState().clearExpired()
})

afterEach(() => {
  http.defaults.adapter = originalAdapter
})

describe('Axios session API client', () => {
  it('loads a CSRF token before a write and sends credentials with Axios', async () => {
    const calls: InternalAxiosRequestConfig[] = []
    const adapter: AxiosAdapter = async (config) => {
      calls.push(config)
      if (config.url === '/auth/csrf') {
        return makeResponse(config, { token: 'masked-csrf', headerName: 'X-CSRF-TOKEN' })
      }
      return makeResponse(config, { id: '1' })
    }
    http.defaults.adapter = adapter

    const data = await api<{ id: string }>('/auth/register', { method: 'POST', data: { email: 'a@b.c' } })
    expect(data).toEqual({ id: '1' })
    expect(calls).toHaveLength(2)
    expect(calls[0].baseURL).toBe('/api/v1')
    expect(calls[0].url).toBe('/auth/csrf')
    expect(calls[1].url).toBe('/auth/register')
    expect(calls[1].withCredentials).toBe(true)
    expect(AxiosHeaders.from(calls[1].headers).get('X-CSRF-TOKEN')).toBe('masked-csrf')
  })

  it('does not emit session-expiry events or mark expired for a failed login', async () => {
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === '/auth/csrf') {
        return makeResponse(config, { token: 'x', headerName: 'X-CSRF-TOKEN' })
      }
      throw makeError(config, { code: 'INVALID_CREDENTIALS', message: 'Sai thông tin' }, 401)
    }
    http.defaults.adapter = adapter

    const listener = vi.fn()
    window.addEventListener('luma:unauthorized', listener)
    await expect(api('/auth/login', { method: 'POST', data: new URLSearchParams() })).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(listener).not.toHaveBeenCalled()
    expect(useSessionStore.getState().expired).toBe(false)
    window.removeEventListener('luma:unauthorized', listener)
  })

  it('notifies Zustand session store and app if a protected write loses its session', async () => {
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === '/auth/csrf') {
        return makeResponse(config, { token: 'x', headerName: 'X-CSRF-TOKEN' })
      }
      throw makeError(config, { message: 'Phiên đã hết' }, 401)
    }
    http.defaults.adapter = adapter

    const listener = vi.fn()
    window.addEventListener('luma:unauthorized', listener)
    await expect(api('/me/preferences', { method: 'PATCH', data: {} })).rejects.toMatchObject({
      status: 401,
    })
    expect(listener).toHaveBeenCalledOnce()
    expect(useSessionStore.getState().expired).toBe(true)
    window.removeEventListener('luma:unauthorized', listener)
  })

  it('clears cached CSRF token after a 403 error and refreshes on retry', async () => {
    let csrfCount = 0
    let failedOnce = false
    const adapter: AxiosAdapter = async (config) => {
      if (config.url === '/auth/csrf') {
        csrfCount += 1
        return makeResponse(config, { token: 'csrf-' + csrfCount, headerName: 'X-CSRF-TOKEN' })
      }
      if (!failedOnce) {
        failedOnce = true
        throw makeError(config, { message: 'CSRF expired' }, 403)
      }
      return makeResponse(config, { ok: true })
    }
    http.defaults.adapter = adapter

    await expect(api('/notes', { method: 'POST', data: { body: 'hi' } })).rejects.toMatchObject({
      status: 403,
    })
    const result = await api<{ ok: boolean }>('/notes', { method: 'POST', data: { body: 'hi' } })
    expect(result).toEqual({ ok: true })
    expect(csrfCount).toBe(2)
  })
})
