import { beforeEach, describe, expect, it } from 'vitest'
import { useSavedLessonsStore } from './savedLessonsStore'
import { useSessionStore } from './sessionStore'
import { useUiStore } from './uiStore'

describe('Zustand frontend stores', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useSessionStore.setState({ expired: false, online: true })
    useUiStore.setState({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      morePracticeOpen: false,
      readerPrefs: {},
    })
    useSavedLessonsStore.getState().reset()
  })

  it('tracks session expiry and connectivity state', () => {
    useSessionStore.getState().markExpired()
    expect(useSessionStore.getState().expired).toBe(true)
    useSessionStore.getState().clearExpired()
    expect(useSessionStore.getState().expired).toBe(false)

    useSessionStore.getState().setOnline(false)
    expect(useSessionStore.getState().online).toBe(false)
  })

  it('manages UI toggles and persists sidebar and reader preferences', () => {
    useUiStore.getState().toggleSidebar()
    useUiStore.getState().toggleMorePractice()
    useUiStore.getState().setReaderPref('user-1', { translate: false, silent: true })

    expect(useUiStore.getState().sidebarCollapsed).toBe(true)
    expect(useUiStore.getState().morePracticeOpen).toBe(true)
    expect(useUiStore.getState().readerPrefs['user-1']).toEqual({ translate: false, silent: true })

    const persisted = JSON.parse(window.localStorage.getItem('luma:ui') || '{}')
    expect(persisted.state.sidebarCollapsed).toBe(true)
    expect(persisted.state.morePracticeOpen).toBeUndefined()
  })

  it('persists saved lesson bookmarks per account and toggles cleanly', () => {
    const lessonId = '11111111-1111-4111-8111-111111111111'
    expect(useSavedLessonsStore.getState().toggleLesson('acc-1', lessonId)).toBeNull()
    expect(useSavedLessonsStore.getState().byAccount['acc-1']).toEqual([lessonId])

    // Separate accounts stay isolated
    useSavedLessonsStore.getState().syncAccount('acc-2')
    expect(useSavedLessonsStore.getState().byAccount['acc-2']).toEqual([])

    // Removing the lesson works cleanly
    expect(useSavedLessonsStore.getState().toggleLesson('acc-1', lessonId)).toBeNull()
    expect(useSavedLessonsStore.getState().byAccount['acc-1']).toEqual([])
  })
})
