import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, clearCsrf } from '../api/client'
import type { components } from '../api/schema'

export type User = components['schemas']['User']
export type Preferences = User['preferences']
export type PreferencesPatch = components['schemas']['PreferencesPatch']
type Auth = {
  user: User | null
  loading: boolean
  error: Error | null
  retry: () => void
  login: (email: string, password: string) => Promise<User>
  register: (data: { email: string; password: string; displayName: string }) => Promise<User>
  logout: () => Promise<void>
  update: (data: PreferencesPatch) => Promise<User>
}
const AuthContext = createContext<Auth | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [expired, setExpired] = useState(false)
  const query = useQuery<User | null>({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await api<User>('/me')
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },
    retry: false,
    staleTime: 60_000,
  })
  useEffect(() => {
    const reset = () => {
      setExpired(true)
      void queryClient.cancelQueries()
      clearCsrf()
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      queryClient.setQueryData(['me'], null)
    }
    window.addEventListener('luma:unauthorized', reset)
    return () => window.removeEventListener('luma:unauthorized', reset)
  }, [queryClient])
  async function login(email: string, password: string) {
    await api('/auth/login', { method: 'POST', body: new URLSearchParams({ email, password }) })
    clearCsrf()
    const me = await api<User>('/me')
    await queryClient.cancelQueries()
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
    setExpired(false)
    queryClient.setQueryData(['me'], me)
    return me
  }
  async function register(data: { email: string; password: string; displayName: string }) {
    await api('/auth/register', { method: 'POST', body: JSON.stringify(data) })
    return login(data.email, data.password)
  }
  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    await queryClient.cancelQueries()
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
    clearCsrf()
    queryClient.setQueryData(['me'], null)
    setExpired(false)
  }
  async function update(data: PreferencesPatch) {
    try {
      const me = await api<User>('/me/preferences', { method: 'PATCH', body: JSON.stringify(data) })
      queryClient.setQueryData(['me'], me)
      return me
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) await query.refetch()
      throw e
    }
  }
  return (
    <AuthContext.Provider
      value={{
        user: expired ? null : query.data || null,
        loading: query.isPending,
        error: query.error,
        retry: () => {
          setExpired(false)
          void query.refetch()
        },
        login,
        register,
        logout,
        update,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is required')
  return value
}
