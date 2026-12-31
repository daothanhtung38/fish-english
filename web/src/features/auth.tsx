import { createContext, useContext, useEffect } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, clearCsrf } from '../api/client'
import type { components } from '../api/schema'
import { queryKeys } from '../app/queryClient'
import { useSessionStore } from '../stores/sessionStore'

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
  const expired = useSessionStore((state) => state.expired)
  const markExpired = useSessionStore((state) => state.markExpired)
  const clearExpired = useSessionStore((state) => state.clearExpired)

  const query = useQuery<User | null>({
    queryKey: queryKeys.me,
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
      markExpired()
      void queryClient.cancelQueries()
      clearCsrf()
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      queryClient.setQueryData(queryKeys.me, null)
    }
    window.addEventListener('luma:unauthorized', reset)
    return () => window.removeEventListener('luma:unauthorized', reset)
  }, [queryClient, markExpired])

  const loginMutation = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      await api('/auth/login', { method: 'POST', data: new URLSearchParams({ email, password }) })
      clearCsrf()
      return api<User>('/me')
    },
    onSuccess: async (me) => {
      await queryClient.cancelQueries()
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      clearExpired()
      queryClient.setQueryData(queryKeys.me, me)
    },
  })

  const registerMutation = useMutation({
    mutationFn: async (data: { email: string; password: string; displayName: string }) => {
      await api('/auth/register', { method: 'POST', data })
      return loginMutation.mutateAsync({ email: data.email, password: data.password })
    },
  })

  const logoutMutation = useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST' }),
    onSuccess: async () => {
      await queryClient.cancelQueries()
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' })
      clearCsrf()
      queryClient.setQueryData(queryKeys.me, null)
      clearExpired()
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: PreferencesPatch) => api<User>('/me/preferences', { method: 'PATCH', data }),
    onSuccess: (me) => {
      queryClient.setQueryData(queryKeys.me, me)
    },
    onError: async (e) => {
      if (e instanceof ApiError && e.status === 409) await query.refetch()
    },
  })

  return (
    <AuthContext.Provider
      value={{
        user: expired ? null : query.data || null,
        loading: query.isPending,
        error: query.error,
        retry: () => {
          clearExpired()
          void query.refetch()
        },
        login: (email, password) => loginMutation.mutateAsync({ email, password }),
        register: (data) => registerMutation.mutateAsync(data),
        logout: () => logoutMutation.mutateAsync(),
        update: (data) => updateMutation.mutateAsync(data),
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
