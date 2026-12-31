import { test, expect, type Page } from '@playwright/test'
import { register } from './learner'

async function capture(page: Page, name: string, mobile: boolean) {
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({
    path: 'test-results/screenshots/assessment-' + name + (mobile ? '-mobile' : '-desktop') + '.png',
    scale: 'css',
    animations: 'disabled',
  })
}

test('writing locks the submitted revision and keeps the next edit', async ({ page, isMobile }) => {
  await register(page)
  await page.goto('/writing')
  await expect(page.locator('.as-prompts a')).toHaveCount(3)
  await capture(page, 'library', isMobile)
  await page.getByRole('link', { name: /Nhờ chỉ đường/ }).click()
  const textbox = page.getByRole('textbox', { name: 'Bài viết' })
  await textbox.fill('how can I get to the station')
  await expect(page.getByText('Đã lưu bản 1')).toBeVisible()
  await capture(page, 'editor', isMobile)
  const sent = page.waitForResponse((r) => r.url().endsWith('/writing/submissions') && r.status() === 202)
  await page.getByRole('button', { name: 'Nộp bài' }).click()
  await sent
  await textbox.fill('Could you show me the way to the station?')
  await expect(page.getByText('Đã lưu bản 2')).toBeVisible()
  await page.getByRole('link', { name: 'Xem góp ý' }).click()
  await expect(page.locator('.as-status blockquote')).toHaveText('how can I get to the station')
  await expect(page.locator('.as-issue').first()).toBeVisible()
  await capture(page, 'feedback', isMobile)
  await page.getByRole('link', { name: 'Làm lại' }).click()
  await expect(page.getByRole('heading', { name: 'Góp ý bản 1' })).toBeVisible()
  await expect(textbox).toHaveValue('Could you show me the way to the station?')
  await page.getByLabel('Chọn phiên bản').selectOption('1')
  await page.getByRole('button', { name: 'Khôi phục bản 1' }).click()
  await expect(page.getByText('Đã lưu bản 3')).toBeVisible()
})

test('authorized transcript can be corrected before publishing', async ({ page, isMobile }) => {
  await register(page)
  await page.goto('/topics?dialog=import')
  await page.getByRole('button', { name: 'Video YouTube' }).click()
  await page.getByLabel('Liên kết YouTube').fill('https://youtu.be/abcdefghijk')
  await page.getByLabel('Tên bài học').fill('Sample for preview')
  await page.getByLabel('Phụ đề do bạn cung cấp').fill('Good morning. | Chào buổi sáng.\nHave a nice day!')
  await page.getByLabel(/Tôi có quyền/).check()
  await page.getByRole('button', { name: 'Tạo phụ đề' }).click()
  await page.getByRole('link', { name: 'Xem và sửa phụ đề' }).click()
  await expect(page.locator('.as-cue')).toHaveCount(2)
  await capture(page, 'preview', isMobile)
  await page.getByLabel('Kết thúc (ms)').first().fill('4000')
  await expect(page.getByRole('button', { name: 'Đăng bài học' })).toBeDisabled()
  await page.getByLabel('Kết thúc (ms)').first().fill('1250')
  await page.getByRole('button', { name: 'Đăng bài học' }).click()
  await expect(page.getByText('Đã lưu phụ đề · Phiên bản 1')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Kết thúc (ms)').first()).toHaveValue('1250')
})

test('speech sends nothing until opt-in and erases uploaded audio', async ({ page }) => {
  await register(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        const context = new AudioContext()
        const destination = context.createMediaStreamDestination()
        const tone = context.createOscillator()
        tone.connect(destination)
        tone.start()
        return destination.stream
      },
    })
  })
  let uploads = 0
  page.on('request', (r) => {
    if (r.url().endsWith('/recordings')) uploads++
  })
  await page.goto('/lessons/shadowing/coffee')
  await page.getByRole('button', { name: 'Ghi âm', exact: true }).click()
  await expect(page.locator('.sh-meter')).toContainText('1 /')
  await page.getByRole('button', { name: 'Dừng ghi' }).click()
  const submit = page.getByRole('button', { name: 'Chấm thử bản ghi' })
  await expect(submit).toBeDisabled()
  expect(uploads).toBe(0)
  await page.getByLabel(/Tôi đồng ý gửi bản ghi/).check()
  await submit.click()
  await expect(page.getByText('Góp ý theo tiêu chí')).toBeVisible({ timeout: 10000 })
  expect(uploads).toBe(1)
  await page.getByRole('button', { name: 'Xóa bản ghi đã gửi' }).click()
  await expect(page.getByText('Máy chủ không còn giữ âm thanh.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Bản của tôi/ })).toBeEnabled()
})

test('lost submission response can be retried with one debit on a custom prompt', async ({ page }) => {
  await register(page)
  await page.goto('/writing/custom')
  await page.getByLabel('Tiêu đề', { exact: true }).fill('Hỏi lịch làm việc')
  await page.getByLabel('Nội dung đề').fill('Chiều nay bạn có rảnh không?')
  await page.getByRole('button', { name: 'Tạo đề và viết' }).click()
  await page.getByRole('textbox', { name: 'Bài viết' }).fill('Are you free this afternoon?')
  let attempts = 0
  await page.route('**/api/v1/writing/submissions', async (route) => {
    if (++attempts === 1) {
      const received = await route.fetch()
      expect(received.status()).toBe(202)
      await route.abort('failed')
    } else await route.continue()
  })
  const button = page.getByRole('button', { name: 'Nộp bài' })
  await button.click()
  await expect(page.locator('.as-paper [role=alert]')).toBeVisible()
  await button.click()
  await expect(page.getByText('Còn 19 lượt')).toBeVisible()
  await page.getByRole('link', { name: 'Xem góp ý' }).click()
  await page.goto('/jobs')
  await expect(page.locator('.as-history>a')).toHaveCount(1)
})

test('library import preserves the published recording and timestamps', async ({ page }) => {
  await register(page)
  await page.goto('/imports')
  const select = page.getByLabel('Bài miễn phí')
  await expect(select.locator('option').nth(1)).toBeAttached()
  await select.selectOption({ index: 1 })
  await page.getByLabel(/Tôi có quyền/).check()
  await page.getByRole('button', { name: 'Tạo phụ đề' }).click()
  await page.getByRole('link', { name: 'Xem và sửa phụ đề' }).click()
  await expect(page.locator('.as-media video')).toHaveAttribute('src', /.+/)
  await expect(page.getByRole('button', { name: 'Nghe câu' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Đăng bài học' })).toBeEnabled()
})
