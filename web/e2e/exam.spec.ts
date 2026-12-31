import { expect, test, type Page } from '@playwright/test'
import { register } from './learner'

async function preview(page: Page, name: string, mobile: boolean) {
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    return document.fonts.ready
  })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({
    path: 'test-results/screenshots/exam-' + name + (mobile ? '-mobile' : '') + '.png',
    scale: 'css',
    fullPage: true,
    animations: 'disabled',
  })
}
test('Select TOEIC sections, autosave, flag, pause, resume and review', async ({ page, isMobile }) => {
  await register(page)
  await page.goto('/exams/toeic')
  await expect(page.getByRole('heading', { name: 'TOEIC Practice 2026' })).toBeVisible()
  await preview(page, 'catalog', isMobile)
  await page.getByRole('link', { name: 'Xem bộ đề' }).click()
  await page.getByRole('link', { name: 'Chọn phần thi' }).first().click()
  const begin = page.getByRole('button', { name: 'Bắt đầu làm bài' })
  await page.getByRole('button', { name: 'Bỏ chọn tất cả' }).click()
  await expect(begin).toBeDisabled()
  await page.getByRole('checkbox', { name: /Part 1/ }).check()
  await page.getByRole('checkbox', { name: /Part 3/ }).check()
  await expect(page.locator('.ex-total')).toContainText('45 câu')
  const check = page.locator('audio')
  await expect.poll(() => check.evaluate((el: HTMLAudioElement) => el.duration)).toBeGreaterThan(1)
  await page.getByRole('checkbox', { name: /Part 1/ }).uncheck()
  await page.getByRole('checkbox', { name: /Part 3/ }).uncheck()
  await expect(page.locator('.ex-total')).toContainText('0 câu')
  await expect(begin).toBeDisabled()
  await page.getByRole('checkbox', { name: /Part 5/ }).check()
  await page.getByRole('radio', { name: /Luyện tập/ }).check()
  expect(
    await page
      .locator('.ex-config .ex-line')
      .first()
      .evaluate((el) => el.clientHeight),
  ).toBeLessThan(120)
  await preview(page, 'config', isMobile)
  const opened = page.waitForResponse(
    (r) => r.url().endsWith('/exam-runs') && r.request().method() === 'POST',
  )
  await begin.click()
  const run = await (await opened).json()
  expect(run.questions).toHaveLength(4)
  expect(JSON.stringify(run)).not.toMatch(/"(accepted|explanation|correct)":/)
  await page.getByRole('radio').first().check()
  await page.getByRole('button', { name: 'Đánh dấu', exact: true }).click()
  await expect(page.getByText('Đã lưu', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('radio').first()).toBeChecked()
  await expect(page.getByRole('button', { name: 'Bỏ đánh dấu' })).toBeVisible()
  await preview(page, 'room', isMobile)
  await page.getByRole('button', { name: 'Tạm dừng' }).click()
  await expect(page.getByText('Bài thi đang tạm dừng')).toBeVisible()
  await page.clock.setFixedTime(new Date('2020-01-01T00:00:00Z'))
  await page.reload()
  await expect(page.getByText('Bài thi đang tạm dừng')).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục làm bài' }).click()
  await expect(page.locator('.ex-clock')).toHaveText(/^00:0[23]:[0-5][0-9]$/)
  await page.getByRole('button', { name: 'Câu tiếp', exact: true }).click()
  await page.context().setOffline(true)
  await page.getByRole('radio').nth(2).check()
  await expect(page.locator('.ex-top').getByRole('button', { name: 'Nộp bài' })).toBeDisabled()
  await page.context().setOffline(false)
  await expect(page.getByText('Đã lưu', { exact: true })).toBeVisible()
  await page.locator('.ex-top').getByRole('button', { name: 'Nộp bài' }).click()
  await expect(page.getByRole('dialog')).toContainText('Còn 2 câu')
  await page.getByRole('button', { name: 'Xác nhận nộp' }).click()
  await expect(page.getByRole('heading', { name: 'Phân tích bài thi' })).toBeVisible()
  await expect(page.locator('.ex-score')).toContainText('2 / 4')
  await preview(page, 'result', isMobile)
  await page.getByRole('link', { name: 'Xem lời giải' }).click()
  await expect(page.locator('.ex-explain')).toContainText('will')
  await preview(page, 'review', isMobile)
})
test('IELTS listening, typed answer and Reading are separate papers', async ({ page, isMobile }) => {
  await register(page)
  await page.goto('/exams/ielts/sets/2026')
  await expect(page.locator('.ex-paper')).toHaveCount(2)
  await page.getByRole('link', { name: 'Chọn phần thi' }).first().click()
  await page.getByRole('button', { name: 'Bắt đầu làm bài' }).click()
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toHaveCount(0)
  await expect
    .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.duration))
    .toBeGreaterThan(3)
  await page.getByRole('textbox').fill('six')
  await expect(page.getByText('Đã lưu', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox')).toHaveValue('six')
  await preview(page, 'listening', isMobile)
  await page.getByRole('button', { name: 'Nộp bài' }).click()
  await page.getByRole('button', { name: 'Xác nhận nộp' }).click()
  await expect(page.locator('.ex-score')).toContainText('1 / 6')
  await page.goto('/exams/ielts/test-1/reading')
  await expect(page.getByRole('heading', { name: 'IELTS Reading 01' })).toBeVisible()
  await expect(page.locator('audio')).toHaveCount(0)
  await page.getByRole('button', { name: 'Bắt đầu làm bài' }).click()
  await expect(page.locator('.ex-material')).toContainText('A cooler street')
  await preview(page, 'reading', isMobile)
})

test('Complete a full listening and reading mini paper and find the same result in history', async ({
  page,
  isMobile,
}) => {
  await register(page)
  await page.goto('/exams/toeic/test-2')
  await page.getByRole('button', { name: 'Bắt đầu làm bài' }).click()
  const picks = [1, 3, 0, 2, 0, 1]
  for (const [i, pick] of picks.entries()) {
    await expect(page.locator('.ex-work>.ex-heading')).toContainText('Câu ' + (i + 1) + ' / 6')
    if (i === 0) {
      await page.locator('audio').evaluate(async (a: HTMLAudioElement) => {
        await a.play()
        a.pause()
      })
      await expect
        .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.duration))
        .toBeGreaterThan(4)
    }
    if (i === 3) await expect(page).toHaveURL(/exam\/reading\?run=/)
    await page.getByRole('radio').nth(pick).check()
    if (i !== 5) await page.getByRole('button', { name: 'Câu tiếp', exact: true }).click()
  }
  await page.locator('.ex-top').getByRole('button', { name: 'Nộp bài' }).click()
  await page.getByRole('button', { name: 'Xác nhận nộp' }).click()
  await expect(page.locator('.ex-score')).toContainText('6 / 6')
  await expect(page.locator('.ex-skill')).toHaveCount(2)
  await preview(page, 'complete', isMobile)
  const url = page.url()
  await page.goto('/exams/toeic')
  await page.locator('.ex-history a').first().click()
  await expect(page).toHaveURL(url)
})
