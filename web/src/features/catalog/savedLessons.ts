import { useCallback, useEffect } from 'react'
import { useAuth } from '../auth'
import { emptyIds, useSavedLessonsStore } from '../../stores/savedLessonsStore'

/** Device-local lesson bookmarks managed via Zustand, separated by the signed-in account. */
export function useSavedLessons() {
  const { user } = useAuth()
  const accountId = user?.id || 'guest'
  const ids = useSavedLessonsStore((state) => state.byAccount[accountId] ?? emptyIds)
  const syncAccount = useSavedLessonsStore((state) => state.syncAccount)
  const toggleLesson = useSavedLessonsStore((state) => state.toggleLesson)

  useEffect(() => {
    syncAccount(accountId)
  }, [accountId, syncAccount])

  const toggle = useCallback((id: string) => toggleLesson(accountId, id), [accountId, toggleLesson])

  return { ids, toggle }
}
