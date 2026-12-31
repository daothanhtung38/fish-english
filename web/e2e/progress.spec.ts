import { test, expect, type Page } from '@playwright/test'

async function register(page: Page) {
  const email = 'progress-' + crypto.randomUUID() + '@luma.test'
  await page.goto('/register')
  await page.getByLabel('Tên của bạn').fill('An Nguyễn')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('LumaTest!2026')
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click()
  await page.getByRole('button', { name: /Tiếng Anh công việc/ }).click()
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  await page.getByRole('button', { name: 'B1 Trung cấp' }).click()
  await page.getByRole('button', { name: '15 phút' }).click()
  await page.getByRole('button', { name: 'Bắt đầu hành trình' }).click()
  await expect(page).toHaveURL(/dashboard/)

  return email
}
async function screenshot(page: Page, name: string, mobile: boolean) {
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    return document.fonts.ready
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({
    path: 'test-results/screenshots/' + name + (mobile ? '-mobile' : '-desktop') + '.png',
    scale: 'css',
    animations: 'disabled',
    fullPage: true,
  })
}

test('Shadowing handles a denied mic, persists settings and resumes on a different device', async ({
  page,
  browser,
  isMobile,
}) => {
  const email = await register(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        sessionStorage.setItem('requested', 'yes')
        throw new DOMException('denied', 'NotAllowedError')
      },
    })
  })
  await page.goto('/shadowing')
  await page.getByRole('link', { name: 'Mở bài Coffee with a friend', exact: true }).click()
  await expect(page.locator('.sh-practice')).toBeVisible()
  expect(await page.evaluate(() => sessionStorage.getItem('requested'))).toBeNull()
  await screenshot(page, 'shadow', isMobile)
  await page.getByRole('button', { name: 'Ghi âm', exact: true }).click()
  await expect(page.locator('.sh-practice')).toContainText('Micro đang bị chặn')
  const saved = page.waitForResponse((r) => r.url().endsWith('/me/playback') && r.ok())
  await page.getByLabel('Tốc độ phát').selectOption('0.75')
  await saved
  const interval = page.waitForResponse((r) => r.url().endsWith('/activity') && r.status() === 204)
  await page.getByRole('button', { name: 'Nghe mẫu' }).click()
  await expect(page.locator('.ds-player audio')).toHaveJSProperty('paused', false)
  await expect
    .poll(() => page.locator('.ds-player audio').evaluate((a) => (a as HTMLAudioElement).currentTime))
    .toBeGreaterThan(1.1)
  await page.getByLabel(/Ghi chú riêng/).fill('Review rising intonation')
  await page.getByRole('button', { name: 'Lưu ghi chú' }).click()
  await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Hoàn thành câu' }).click()
  await expect(page.locator('.ds-count')).toContainText('1 / 2')
  await interval
  await page.close()
  const other = await browser.newPage({
    viewport: isMobile ? { width: 360, height: 820 } : { width: 1366, height: 940 },
  })
  try {
    await other.goto('http://127.0.0.1:5173/dashboard')
    await other.getByLabel('Email', { exact: true }).fill(email)
    await other.getByLabel('Mật khẩu', { exact: true }).fill('LumaTest!2026')
    await other.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    await other.getByRole('link', { name: 'Tiếp tục học' }).click()
    await expect(other.getByRole('button', { name: 'Chọn câu 2' })).toHaveAttribute('aria-pressed', 'true')
    await expect(other.getByLabel('Tốc độ phát')).toHaveValue('0.75')
    await other.goto('http://127.0.0.1:5173/progress')
    await expect(other.locator('.pg-metrics')).toContainText('10 XP')
    await expect(other.locator('.pg-metrics strong').first()).not.toHaveText('0 phút')
    await expect(other.locator('.pg-map button[aria-pressed=true]')).toHaveAccessibleName(/10 XP/)
    await screenshot(other, 'progress', isMobile)
    await other.locator('.pg-root nav').getByText('Lịch sử luyện tập').click()
    await expect(other.locator('.pg-entry')).toHaveCount(1)
    await screenshot(other, 'history', isMobile)
    await other.locator('.pg-root nav').getByText('Ghi chú cá nhân').click()
    await expect(other.locator('.pg-notes')).toContainText('Review rising intonation')
    await other.getByRole('button', { name: 'Chỉnh sửa' }).click()
    await other.getByLabel('Nội dung ghi chú').fill('New intonation')
    await other.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await expect(other.locator('.pg-notes')).toContainText('New intonation')
  } finally {
    await other.close()
  }
})

test('Local microphone clips, missing devices, silence and cleanup', async ({ page }) => {
  await register(page)
  await page.addInitScript(() => {
    const revoke = URL.revokeObjectURL
    URL.revokeObjectURL = (url) => {
      sessionStorage.setItem('revoked', 'true')
      revoke(url)
    }
    let n = 0
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        if (!n++) throw new DOMException('missing', 'NotFoundError')
        const context = new AudioContext()
        const out = context.createMediaStreamDestination()
        const tone = context.createOscillator()
        tone.connect(out)
        if (n > 2) tone.start()
        const track = out.stream.getAudioTracks()[0]
        const stop = track.stop.bind(track)
        track.stop = () => {
          stop()
          sessionStorage.setItem('stopped', String(n))
          void context.close()
        }
        return out.stream
      },
    })
  })
  await page.goto('/lessons/shadowing/coffee')
  const record = page.getByRole('button', { name: 'Ghi âm', exact: true })
  const stop = page.getByRole('button', { name: 'Dừng ghi' })
  await record.click()
  await expect(page.locator('.sh-practice')).toContainText('Không tìm thấy micro')
  await record.click()
  await expect(page.locator('.sh-meter')).toContainText('1 /')
  await stop.click()
  await expect(page.locator('.sh-practice')).toContainText('Chưa nghe thấy')
  await record.click()
  await expect(page.locator('.sh-meter')).toContainText('1 /')
  await stop.click()
  await page.getByRole('button', { name: /Bản của tôi/ }).click()
  await expect(page.locator('.sh-practice audio')).toHaveJSProperty('paused', false)
  await page.getByRole('button', { name: 'Nghe mẫu' }).click()
  await expect(page.locator('.sh-practice audio')).toHaveJSProperty('paused', true)
  await expect(page.locator('.ds-count')).toContainText('0 / 2')
  await page.getByRole('button', { name: 'Ghi lại' }).click()
  await expect(stop).toBeVisible()
  await page.locator('.ds-back').click()
  await expect(page.locator('.ds-room')).toHaveCount(0)
  expect(
    await page.evaluate(() => [sessionStorage.getItem('stopped'), sessionStorage.getItem('revoked')]),
  ).toEqual(['4', 'true'])
})
