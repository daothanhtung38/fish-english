import routes from './routes.json'
import mobile from './mobile.json'
import { useSyncExternalStore } from 'react'

export interface ScreenRoute {
  path: string
  title: string
  kind: string
  active?: string
}
export const screens: Record<string, ScreenRoute> = routes
export const phoneFor = Object.fromEntries(Object.entries(mobile).map(([phone, desktop]) => [desktop, phone]))
export const pageList = Object.entries(screens)
export const routeFor = (path: string) =>
  pageList.find(([, s]) => s.path === path && s.kind !== 'mobile')?.[0]
export const pathFor = (id: string) => screens[id]?.path ?? '/menu'
const phoneQuery = '(max-width: 600px)'
function listen(update: () => void) {
  const phone = window.matchMedia(phoneQuery)
  phone.addEventListener('change', update)
  return () => phone.removeEventListener('change', update)
}
export function usePhone() {
  return useSyncExternalStore(
    listen,
    () => window.matchMedia(phoneQuery).matches,
    () => false,
  )
}
export interface Block {
  x: number
  y: number
  w: number
  h: number
  type: string
  name?: string
  text?: string
  to?: string
  pic?: string
  ic?: string
  bg?: string
  border?: string
  col?: string
  size?: number
  weight?: number
  align?: 'left' | 'center' | 'right'
  line?: number
  r?: number
  opacity?: number
  gradient?: { colour: string; dir: string; stops: [number, number][] }
  children?: Block[]
}
export interface ScreenData {
  id: string
  title: string
  width: number
  height: number
  blocks: Block[]
}
export function label(n: Block): string {
  return n.text || n.children?.map(label).filter(Boolean).join(' ') || ''
}
export const normalize = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .trim()
export function photo(id: string) {
  return (
    '/assets/' +
    (['tea', 'room', 'london', 'study', 'microphone'].includes(id) ? '' : 'professional/') +
    id +
    '.jpg'
  )
}
