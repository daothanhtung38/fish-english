import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: false,
    },
  },
})

export const queryKeys = {
  me: ['me'] as const,
  catalog: {
    all: ['catalog'] as const,
    topics: ['catalog', 'topics'] as const,
    tags: ['catalog', 'tags'] as const,
    dashboard: ['catalog', 'dashboard'] as const,
  },
  progress: (userId: string) => ['progress', userId] as const,
  vocabulary: (userId: string) => ['vocabulary', userId] as const,
}
