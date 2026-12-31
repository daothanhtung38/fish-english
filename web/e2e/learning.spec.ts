import { test, expect, type Page } from '@playwright/test'
import { register } from './learner'

async function shot(page: Page, name: string, mobile: boolean) {
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({
    path: 'test-results/screenshots/learning-' + name + (mobile ? '-mobile' : '-desktop') + '.png',
    animations: 'disabled',
    scale: 'css',
  })
}
test('grammar answers use stable IDs, count a retry once and keep progress', async ({ page, isMobile }) => {
  await register(page)
  await page.goto('/grammar')
  await expect(page.locator('.lr-list a')).toHaveCount(6)
  await shot(page, 'grammar', isMobile)
  await page.locator('.lr-list a').first().click()
  await page.getByRole('link', { name: /Luyện tập 4 câu/ }).click()
  for (let i = 0; i < 2; i++) {
    await page.locator('.lr-options button').filter({ hasText: 'We' }).click()
    await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click()
    await expect(page.locator('.lr-result')).toContainText('Chính xác!')
    await expect(page.locator('.lr-quiz')).toContainText('Đã đúng 1/4')
    if (i === 0) await page.getByRole('button', { name: 'Làm lại' }).click()
  }
  await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
  await page.getByLabel('Điền từ').fill('he')
  await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click()
  await expect(page.locator('.lr-quiz')).toContainText('Đã đúng 2/4')
  await page.reload()
  await expect(page.locator('.lr-quiz')).toContainText('Đã đúng 2/4')
})
test('reader preserves the middle of a paragraph, translation and read only mode', async ({
  page,
  isMobile,
}) => {
  await register(page)
  await page.goto('/stories')
  await expect(page.locator('.lr-card')).toHaveCount(3)
  await shot(page, 'shelf', isMobile)
  await page.getByRole('link', { name: /The hidden path/ }).click()
  const audio = page.locator('.lr-paper audio')
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.readyState)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Đoạn sau' }).click()
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(6)
  await page.getByRole('button', { name: 'Ẩn bản dịch' }).click()
  await page.getByRole('button', { name: 'Chỉ đọc' }).click()
  await expect(page.locator('.lr-player')).toHaveCount(0)
  expect(await audio.evaluate((a: HTMLAudioElement) => a.paused && a.muted)).toBe(true)
  const at = await audio.evaluate((a: HTMLAudioElement) => a.currentTime)
  await expect
    .poll(async () => {
      const res = await page.request.get('/api/v1/stories/the-hidden-path')
      return (await res.json()).work.bookmark?.positionMs
    })
    .toBeCloseTo(at * 1000, -2)
  await page.goto('/dashboard')
  await page.goto('/stories/the-hidden-path')
  await expect(page.locator('.lr-text [aria-current=true]')).toContainText('The path led')
  await expect(page.locator('.lr-text p')).toHaveCount(0)
  await expect.poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime)).toBeCloseTo(at, 1)
  await page.getByRole('button', { name: 'Bật nghe' }).click()
  await page.getByRole('button', { name: 'Hiện bản dịch' }).click()
  await page.evaluate(() => window.scrollTo(0, 0))
  await shot(page, 'reader', isMobile)
  await page.goto('/reading')
  await page.locator('.lr-options button').filter({ hasText: 'Record a podcast' }).click()
  await page.getByRole('button', { name: 'Kiểm tra', exact: true }).click()
  await expect(page.locator('.lr-result')).toContainText('Chính xác!')
})
test('podcast advances, subtitles remain personal and the public journal is readable', async ({
  page,
  isMobile,
}) => {
  await page.goto('/blog/blog')
  await expect(page.locator('.lr-card').first()).toBeVisible()
  await shot(page, 'blog', isMobile)
  await page.getByRole('link', { name: /Nghe mỗi ngày từ đâu/ }).click()
  await expect(page.locator('.lr-article')).toContainText('Lượt đầu')
  await register(page)
  await page.goto('/shorts')
  await page.getByRole('button', { name: 'Phát', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible()
  await page.locator('.lr-paper audio').evaluate((a: HTMLAudioElement) => {
    a.currentTime = a.duration - 0.3
  })
  await expect(page).toHaveURL(/shorts\?track=friends/)
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible()
  await page.goto('/community-lessons/channels/everyday')
  await page.getByRole('link', { name: /Coffee with a friend/ }).click()
  await page.getByLabel('Tiếng Việt', { exact: true }).first().fill('Bản dịch của riêng tôi')
  await page.getByRole('button', { name: 'Lưu phụ đề' }).click()
  await expect(page.locator('.learn [role=status]')).toContainText('Đã lưu')
  await page.reload()
  await expect(page.getByLabel('Tiếng Việt', { exact: true }).first()).toHaveValue('Bản dịch của riêng tôi')
  await shot(page, 'subtitles', isMobile)
})
test('editor can preview a specific article revision', async ({ page, isMobile }) => {
  await page.goto('/editor/articles')
  await page.getByLabel('Email', { exact: true }).fill('editor@luma.local')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.LUMA_DEMO_PASSWORD || 'LumaDemo!2026')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.locator('.lr-desk aside button').filter({ hasText: 'Nghe mỗi ngày từ đâu' }).first().click()
  await expect(page.locator('.lr-article')).toContainText('Lượt đầu')
  await shot(page, 'desk', isMobile)
})
