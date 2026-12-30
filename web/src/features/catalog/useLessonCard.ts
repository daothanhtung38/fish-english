import { useState } from 'react'
import type { LessonCardData } from '../../api/catalog'
import { useSavedLessons } from './savedLessons'
import { isSample } from './sampleLessons'

/** Shared destinations and device-local bookmarks for the library and home. */
export function useLessonCard(lesson: LessonCardData) {
  const { ids, toggle } = useSavedLessons()
  const [error, setError] = useState('')
  const saved = ids.includes(lesson.id)
  const preview = isSample(lesson.id)
  const href = (preview ? '/practice/' : '/lessons/') + lesson.slug
  const cover =
    lesson.slug === 'plans-for-the-weekend' && lesson.coverUrl === '/assets/tea.jpg'
      ? '/assets/professional/friends.jpg'
      : lesson.coverUrl || '/assets/study.jpg'
  const saveProps = {
    'aria-label': (saved ? 'Bỏ lưu ' : 'Lưu ') + lesson.title,
    'aria-pressed': saved,
    title: saved ? 'Bỏ lưu bài trên thiết bị này' : 'Lưu bài trên thiết bị này',
    onClick: () => setError(toggle(lesson.id) || ''),
  }
  return { href, cover, preview, saved, saveProps, error }
}
