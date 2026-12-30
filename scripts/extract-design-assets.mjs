import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const html = fs.readFileSync(path.join(root, '../Luma-Professional.html'), 'utf8')
const data = JSON.parse(html.split('id="data">')[1].split('</script>')[0])
const dest = path.join(root, 'web/public/assets')
fs.mkdirSync(dest, { recursive: true })
for (const name of ['tea', 'london', 'room', 'microphone', 'study']) {
  const uri = data.images[name]
  const ext = uri.startsWith('data:image/png') ? 'png' : 'jpg'
  fs.writeFileSync(path.join(dest, `${name}.${ext}`), Buffer.from(uri.split(',')[1], 'base64'))
}
for (const [name, key] of Object.entries({ 'logo-book': '@openBook', flower: '@flower' })) {
  if (!data.icons[key]) throw new Error(`Missing design asset ${key}`)
  fs.writeFileSync(path.join(dest, `${name}.svg`), data.icons[key])
}
let fonts = ''
for (const face of html.matchAll(/@font-face\s*\{[^}]+\}/g)) {
  if (!face[0].includes('Be Vietnam Pro')) continue
  const match = face[0].match(/data:font\/ttf;base64,([A-Za-z0-9+/=]+)/)
  if (!match) continue
  const weight = face[0].match(/font-weight:\s*(\d+)/)?.[1] || '400'
  fs.writeFileSync(path.join(dest, `be-vietnam-${weight}.ttf`), Buffer.from(match[1], 'base64'))
  fonts += `@font-face{font-family:'Be Vietnam Pro';font-style:normal;font-weight:${weight};font-display:swap;src:url('/assets/be-vietnam-${weight}.ttf') format('truetype')}\n`
}
fs.writeFileSync(path.join(root, 'web/src/fonts.css'), fonts)
console.log('Extracted approved local design assets into web/public/assets')
