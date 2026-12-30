import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

async function login(page: Page, role: 'demo' | 'editor', destination = '/topics') {
  await page.goto(destination)
  await expect(page).toHaveURL(/login/)
  await page.getByLabel('Email', { exact: true }).fill(`${role}@luma.local`)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.LUMA_DEMO_PASSWORD || 'LumaDemo!2026')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(destination + '$'))
}
function expectFits(page: Page) {
  return expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
test('a learner filters the real catalog and opens bilingual media', async ({ page, isMobile }) => {
  await login(page, 'demo')
  await expect(page.locator('.catalog-card')).not.toHaveCount(0)
  await page.getByLabel('Tìm bài học', { exact: true }).fill('Coffee with a friend')
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page).toHaveURL(/q=Coffee/)
  await page.getByLabel('Trình độ', { exact: true }).selectOption('A2')
  await expect(page).toHaveURL(
    (url) => url.searchParams.get('q') === 'Coffee with a friend' && url.searchParams.get('level') === 'A2',
  )
  await expect(page.locator('.catalog-card')).toHaveCount(1)
  // A slower result for a previous filter must never overwrite the final choice.
  await page.route('**/api/v1/lessons?*', async (route) => {
    if (new URL(route.request().url()).searchParams.get('level') === 'A1') {
      await new Promise((resolve) => setTimeout(resolve, 350))
    }
    await route.continue().catch(() => {})
  })
  const oldRequest = page.waitForRequest(
    (req) => req.url().includes('/api/v1/lessons?') && new URL(req.url()).searchParams.get('level') === 'A1',
  )
  await page.getByLabel('Trình độ', { exact: true }).selectOption('A1')
  await oldRequest
  await page.getByLabel('Trình độ', { exact: true }).selectOption('A2')
  await expect(page.locator('.catalog-card')).toHaveCount(1)
  await expect(page.getByLabel('Trình độ', { exact: true })).toHaveValue('A2')
  await page.reload()
  await expect(page.getByLabel('Tìm bài học', { exact: true })).toHaveValue('Coffee with a friend')
  await expect(page.getByLabel('Trình độ', { exact: true })).toHaveValue('A2')
  await page.getByRole('link', { name: 'Mở bài Coffee with a friend', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Coffee with a friend', exact: true })).toBeVisible()
  await expect(page.locator('.transcript-row')).toHaveCount(2)
  await expect(page.locator('audio')).toBeVisible()
  await expect
    .poll(() =>
      page
        .locator('audio')
        .evaluate((el: HTMLAudioElement) => Number.isFinite(el.duration) && el.duration > 0),
    )
    .toBe(true)
  await page.getByRole('button', { name: 'Ẩn bản dịch' }).click()
  await expect(page.locator('.translation')).toHaveCount(0)
  await page.getByRole('button', { name: 'Hiện bản dịch' }).click()
  await expect(page.locator('.translation')).toHaveCount(2)
  await page.goBack()
  await expect(page.getByLabel('Trình độ', { exact: true })).toHaveValue('A2')
  await expect(page.getByLabel('Tìm bài học', { exact: true })).toHaveValue('Coffee with a friend')
  await page.getByRole('link', { name: 'Mở bài Coffee with a friend', exact: true }).click()
  await expectFits(page)
  await page.screenshot({
    path: `test-results/screenshots/study-lesson-${isMobile ? 'mobile' : 'desktop'}.png`,
    fullPage: true,
  })
})

test('an editor sees media failures and cannot publish incomplete sample drafts', async ({ page }) => {
  await login(page, 'editor', '/editor/lessons')
  await page.getByLabel('Tìm học liệu quản trị').fill('draft-unavailable-media')
  await page.getByRole('button', { name: 'Mở nháp', exact: true }).click()
  await page.getByRole('button', { name: 'Xem trước', exact: true }).click()
  await expect(page.locator('.editor-preview').getByRole('alert')).toContainText('Chưa phát được nguồn nghe')
  await page.getByRole('button', { name: 'Biên soạn', exact: true }).click()
  await page.getByRole('button', { name: 'Xuất bản', exact: true }).click()
  await expect(page.getByRole('alert').filter({ visible: true })).toContainText(
    'Không tìm thấy tệp nguồn nghe nội bộ',
  )
  await page.getByRole('main').getByRole('link', { name: 'Quản lý học liệu', exact: true }).click()
  await page.getByLabel('Tìm học liệu quản trị').fill('draft-missing-translation')
  await page.getByRole('button', { name: 'Mở nháp', exact: true }).click()
  await page.getByRole('button', { name: 'Xuất bản', exact: true }).click()
  await expect(page.getByRole('alert').filter({ visible: true })).toContainText('cần bản dịch tiếng Việt')
})

test('Plus and editorial content respect learner permissions', async ({ page }) => {
  await login(page, 'demo')
  await page.getByRole('button', { name: /^Bộ lọc/ }).click()
  await page.getByLabel('Quyền truy cập').selectOption('PLUS')
  await page.getByRole('link', { name: 'Mở bài The power of a pause', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Bài học dành cho Fish Plus' })).toBeVisible()
  await expect(page.locator('audio')).toHaveCount(0)
  await expect(page.locator('.transcript-row')).toHaveCount(0)
  expect((await page.request.get('/media/the-power-of-a-pause.wav')).status()).toBe(404)
  await page.getByRole('link', { name: 'Khám phá bài miễn phí' }).click()
  await expect(page.getByLabel('Quyền truy cập')).toHaveValue('FREE')
  await expect(page.locator('.catalog-plus')).toHaveCount(0)
  await page.getByLabel('Tìm bài học', { exact: true }).fill('a-query-with-no-matching-lesson')
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chưa có bài học phù hợp' })).toBeVisible()
  await page.getByRole('button', { name: 'Đặt lại bộ lọc' }).click()
  await expect(page.locator('.catalog-card')).not.toHaveCount(0)
  await page.goto('/editor/lessons')
  await expect(page).toHaveURL(/\/403$/)
})

test('an editor imports, publishes, revises and archives a lesson', async ({ page, request, isMobile }) => {
  test.setTimeout(75000)
  const slug = `browser-${Date.now()}-${Math.random().toString(16).slice(2)}`
  const title = `Browser lesson ${slug}`,
    revised = title + ' revised'
  const draft = JSON.parse(
    readFileSync(new URL('../public/examples/lesson-template.json', import.meta.url), 'utf8'),
  )
  Object.assign(draft, { slug, title })
  await login(page, 'editor', '/editor/lessons')
  await page.getByRole('link', { name: 'Nhập JSON', exact: true }).click()
  await page.getByLabel('Nội dung JSON').fill(JSON.stringify(draft))
  await page.getByRole('button', { name: 'Áp dụng JSON' }).click()
  await expect(page.getByLabel('Tiêu đề', { exact: true })).toHaveValue(title)
  await page.getByRole('button', { name: 'Lưu bản nháp', exact: true }).click()
  await expect(page).toHaveURL(/\/editor\/revisions\//)
  await expect(page.getByRole('status')).toContainText('Đã lưu bản nháp')
  expect((await request.get('/api/v1/lessons/' + slug)).status()).toBe(404)
  await page.getByRole('button', { name: 'Xem trước', exact: true }).click()
  await expect(page.locator('.editor-preview audio')).toBeVisible()
  await expect(page.locator('.editor-preview .transcript-row')).toHaveCount(2)
  await expectFits(page)
  await page.getByRole('button', { name: 'Biên soạn', exact: true }).click()
  await page.getByRole('button', { name: 'Xuất bản', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Đã xuất bản')
  const first = await (await request.get('/api/v1/lessons/' + slug)).json()
  expect(first.lesson.title).toBe(title)
  await page.getByRole('button', { name: 'Tạo bản sửa', exact: true }).click()
  await expect(page.getByLabel('Tiêu đề', { exact: true })).toBeEditable()
  await page.getByLabel('Tiêu đề', { exact: true }).fill(revised)
  await page.getByRole('button', { name: 'Lưu bản nháp', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Đã lưu bản nháp')
  expect((await (await request.get('/api/v1/lessons/' + slug)).json()).lesson.title).toBe(title)
  await page.screenshot({
    path: `test-results/screenshots/study-editor-${isMobile ? 'mobile' : 'desktop'}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Xuất bản', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Đã xuất bản')
  expect((await (await request.get('/api/v1/lessons/' + slug)).json()).lesson.title).toBe(revised)
  await page.getByRole('main').getByRole('link', { name: 'Quản lý học liệu', exact: true }).click()
  await page.getByLabel('Tìm học liệu quản trị').fill(slug)
  page.on('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Lưu trữ ' + revised, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Khôi phục ' + revised, exact: true })).toBeVisible()
  expect((await request.get('/api/v1/lessons/' + slug)).status()).toBe(404)
  await page.getByRole('button', { name: 'Khôi phục ' + revised, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Lưu trữ ' + revised, exact: true })).toBeVisible()
  expect((await request.get('/api/v1/lessons/' + slug)).status()).toBe(200)
  await page.getByRole('button', { name: 'Lưu trữ ' + revised, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Khôi phục ' + revised, exact: true })).toBeVisible()
  await expectFits(page)
})
