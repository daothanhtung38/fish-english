import { describe, it, expect } from 'vitest'
import { cueAt } from './timing'
const cues = [
  [0, 2700],
  [2900, 6100],
].map(([startMs, endMs], i) => ({ id: String(i), seq: i + 1, startMs, endMs, speaker: '', wordLengths: [] }))
describe('half-open media timestamps', () => {
  it.each([
    [0, 0],
    [2699, 0],
    [2700, -1],
    [2899, -1],
    [2900, 1],
    [6099, 1],
    [6100, -1],
  ])('at %i ms', (ms, expected) => {
    expect(cueAt(cues, ms)).toBe(expected)
  })
})
