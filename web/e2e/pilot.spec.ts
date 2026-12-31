import { test, expect, type Page } from '@playwright/test'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { register } from './learner'

async function screenshot(page: Page, name: string, mobile: boolean) {
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({
    path: 'test-results/screenshots/pilot-' + name + (mobile ? '-mobile' : '-desktop') + '.png',
    animations: 'disabled',
    scale: 'css',
  })
}
async function letter(recipient: string, marker: string) {
  let result = ''
  await expect
    .poll(
      () => {
        for (const path of process.env.TEST_OUTBOX
          ? [process.env.TEST_OUTBOX]
          : ['../.run/mail', '../backend/.data/mail']) {
          if (!existsSync(path)) continue
          for (const file of readdirSync(path)
            .filter((f) => f.endsWith('.txt'))
            .sort()
            .reverse()) {
            const value = readFileSync(path + '/' + file, 'utf8')
            if (value.startsWith('To: ' + recipient + '\n') && value.includes(marker)) {
              result = value
              return true
            }
          }
        }
        return false
      },
      { timeout: 14000 },
    )
    .toBe(true)
  return result
}
test('New learner verifies email, receives a personal path, completes a lesson, records and returns to review', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(60000)
  if (isMobile) await page.setViewportSize({ width: 360, height: 720 })
  const email = await register(page)
  await expect(page.locator('.pf-guide')).toBeVisible()
  await expect(page.locator('.side-nav')).not.toContainText('Trò chơi')
  await page.locator('.pf-guide').getByText('Xác minh email').click()
  const code = (await letter(email, 'Xác minh')).match(/là ([0-9]{6})/)![1]
  await page.getByLabel('Mã xác minh').fill(code)
  await page.getByLabel('Mã xác minh').press('Enter')
  await expect(page.getByText('Email đã xác minh')).toBeVisible()
  await page.getByRole('link', { name: 'Tiếp tục học' }).click()
  await expect(page.locator('.pf-cover')).toContainText('Small talk at work')
  await expect(page.locator('.pf-list')).not.toContainText('The power of a pause')
  await screenshot(page, 'path', isMobile)
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        const ctx = new AudioContext()
        const out = ctx.createMediaStreamDestination()
        const tone = ctx.createOscillator()
        tone.connect(out)
        tone.start()
        out.stream.getTracks()[0].addEventListener('ended', () => void ctx.close())
        return out.stream
      },
    })
  })
  await page.goto('/lessons/shadowing/coffee')
  await page.locator('.sh-practice').getByRole('button', { name: 'like', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Lưu từ' }).first().click()
  await expect(page.getByText('Đã lưu câu')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Ghi âm', exact: true }).click()
  await expect(page.locator('.sh-meter')).toContainText('1 /')
  const marked = page.waitForResponse((r) => r.url().endsWith('/me/recorded') && r.status() === 204)
  await page.getByRole('button', { name: 'Dừng ghi' }).click()
  expect((await marked).request().postData()).toBeNull()
  await expect(page.getByRole('button', { name: /Bản của tôi/ })).toBeEnabled()
  const next = page.getByRole('button', { name: 'Hoàn thành câu' })
  await next.click()
  await expect(page.locator('.ds-count')).toContainText('1 / 2')
  const jump = page.getByRole('button', { name: 'Đến câu chưa luyện' })
  if (await jump.isVisible()) await jump.click()
  await next.click()
  await expect(page.getByText('Đã luyện đủ 2 câu')).toBeVisible()
  await page.goto('/dashboard')
  await page.reload()
  await page.locator('.home-due').click()
  await page.getByRole('link', { name: 'Xem nghĩa' }).click()
  await page.getByRole('button', { name: /Thường/ }).click()
  await expect(page.locator('.lx-complete')).toBeVisible()
  await page.goto('/learning-path')
  await expect(page.locator('.pf-checks').locator('[aria-label="Đã xong"]')).toHaveCount(5)
  await expect(page.locator('.pf-list')).toContainText('Đã xong')
})

test('Reset link revokes another tab and cannot be used twice', async ({ page, context }) => {
  const email = await register(page)
  const second = await context.newPage()
  await second.goto('/forgot-password')
  await second.getByLabel('Email đăng ký').fill(email)
  await second.getByRole('button', { name: 'Gửi liên kết' }).click()
  await expect(second.getByRole('heading', { name: 'Kiểm tra hộp thư' })).toBeVisible()
  const token = (await letter(email, 'Đặt lại')).split('#')[1].trim()
  for (const n of [0, 1]) {
    await second.goto('/reset-password#' + token)
    await second.getByLabel('Mật khẩu mới').fill('OtherPass!2026')
    await second.getByRole('button', { name: 'Lưu mật khẩu mới' }).click()
    if (n === 0) {
      await expect(second.getByRole('heading', { name: 'Đã đổi mật khẩu' })).toBeVisible()
      await page.reload()
      await expect(page).toHaveURL(/login/)
      await second.goto('/login')
    } else await expect(second.getByRole('alert')).toContainText('Liên kết không hợp lệ')
  }
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Mật khẩu', { exact: true }).fill('OtherPass!2026')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(/dashboard/)
})

test('Keyboard feedback, short viewport, reconnect, contact and privacy', async ({
  page,
  context,
  isMobile,
}) => {
  await register(page)
  if (isMobile) await page.setViewportSize({ width: 360, height: 690 })
  await page.goto('/feedbacks')
  const open = page.getByRole('button', { name: 'Viết đánh giá' })
  await open.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(/\/feedbacks$/)
  await open.press('Enter')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('radio', { name: '4 sao' }).check()
  const box = dialog.getByRole('textbox')
  await box.fill('Cần thêm câu giao tiếp ở sân bay.')
  if (isMobile) await page.setViewportSize({ width: 360, height: 390 })
  await box.focus()
  const submit = dialog.getByRole('button', { name: 'Gửi đánh giá' })
  await submit.scrollIntoViewIfNeeded()
  await expect(submit).toBeInViewport()
  await expect(box).toBeInViewport()
  await screenshot(page, 'feedback', isMobile)
  await context.setOffline(true)
  await submit.click()
  await expect(dialog.getByRole('alert')).toContainText(/kết nối|mạng/i)
  await expect(box).toHaveValue('Cần thêm câu giao tiếp ở sân bay.')
  await context.setOffline(false)
  await submit.click()
  await expect(dialog).toHaveCount(0)
  if (isMobile) await page.setViewportSize({ width: 360, height: 720 })
  await page.reload()
  await expect(page.locator('.pf-box article').first()).toContainText('Riêng tư')
  await page.goto('/privacy-policy')
  await expect(page.getByRole('heading', { name: 'Micro và thống kê' })).toBeVisible()
  await page.getByText('Liên hệ nhóm Fish English').click()
  await page.getByLabel('Mô tả chi tiết').fill('Kiểm thử kênh nhận lỗi trong bản thử.')
  await page.getByRole('button', { name: 'Gửi yêu cầu' }).click()
  await expect(page.getByText('Đã nhận yêu cầu')).toBeVisible()
  await page.goto('/admin/pilot')
  await expect(page).toHaveURL(/403/)
})
