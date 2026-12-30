import { test, expect, type Page } from '@playwright/test'

async function login(page: Page) {
  await page.goto('/dashboard')
  await page.getByLabel('Email', { exact: true }).fill('demo@luma.local')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.LUMA_DEMO_PASSWORD || 'LumaDemo!2026')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(/dashboard/)
}

test('reference dashboard and dictation layout fit desktop and phone', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1919, height: 960 })
  await login(page)
  await expect(page.locator('.dashboard-catalog-grid .catalog-card')).toHaveCount(4)
  const hero = await page.locator('.reference-hero').boundingBox()
  expect(hero!.height).toBeGreaterThanOrEqual(220)
  expect(hero!.height).toBeLessThan(285)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  if (!isMobile) {
    const boxes = await page
      .locator('.dashboard-catalog-grid .catalog-card')
      .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().y))
    expect(new Set(boxes).size).toBe(1)
  }
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    ;(document.activeElement as HTMLElement)?.blur()
  })
  await page.screenshot({
    path: `test-results/screenshots/study-dashboard-reference-${isMobile ? 'mobile' : 'desktop'}.png`,
  })
  await page.goto('/dictation')
  await expect(page.getByRole('heading', { name: 'Nghe chép chính tả', exact: true })).toBeVisible()
  await expect(page.locator('.catalog-card')).not.toHaveCount(0)
  await expect(page.getByRole('button', { name: /^Bộ lọc/ })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    ;(document.activeElement as HTMLElement)?.blur()
  })
  await page.screenshot({
    path: `test-results/screenshots/study-dictation-reference-${isMobile ? 'mobile' : 'desktop'}.png`,
  })
  if (isMobile) {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: /^Bộ lọc/ }).click()
    await expect(page.getByLabel('Quyền truy cập')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.setViewportSize({ width: 844, height: 390 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('lesson bookmarks survive reload and duration filters apply on the server', async ({ page }) => {
  await login(page)
  await page.goto('/topics')
  const card = page
    .locator('.catalog-card')
    .filter({ has: page.getByRole('heading', { name: 'Coffee with a friend', exact: true }) })
  await card.getByRole('button', { name: 'Lưu Coffee with a friend', exact: true }).click()
  await page.getByRole('button', { name: /^Đã lưu/ }).click()
  await expect(page.locator('.catalog-card')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('.catalog-card')).toHaveCount(1)
  await expect(
    page.getByRole('button', { name: 'Bỏ lưu Coffee with a friend', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Thời lượng', { exact: true }).selectOption('over-10')
  await expect(page.getByRole('heading', { name: 'Chưa có bài học phù hợp' })).toBeVisible()
  await page.getByLabel('Thời lượng', { exact: true }).selectOption('under-5')
  await expect(page.locator('.catalog-card')).toHaveCount(1)
  await page.getByRole('button', { name: 'Bỏ lưu Coffee with a friend', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chưa có bài học đã lưu' })).toBeVisible()
})
