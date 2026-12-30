import type { Cue } from '../../api/study'
export function cueAt(cues: Cue[], ms: number) {
  return cues.findIndex((c) => c.startMs <= ms && ms < c.endMs)
}
export const rates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
export function clock(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
