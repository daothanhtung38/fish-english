import { test, expect } from '@playwright/test'

test('dictation uses the media clock, survives a lost response and resumes a pinned session', async ({
  page,
  isMobile,
}) => {
  const size = isMobile ? 'mobile' : 'desktop'
  await page.setViewportSize(isMobile ? { width: 360, height: 810 } : { width: 1366, height: 960 })
  const url = '/lessons/dictation/lunch-plan'
  await page.goto('/register')
  await page.getByLabel('Tên của bạn').fill('An Nguyễn')
  await page.getByLabel('Email', { exact: true }).fill('study-' + crypto.randomUUID() + '@luma.test')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('LumaTest!2026')
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click()
  await page.getByRole('button', { name: /Tiếng Anh công việc/ }).click()
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  await page.getByRole('button', { name: 'B1 Trung cấp' }).click()
  await page.getByRole('button', { name: '15 phút' }).click()
  await page.getByRole('button', { name: 'Bắt đầu hành trình' }).click()
  await expect(page).toHaveURL(/dashboard/)
  await page.goto('/dictation')
  await page.getByRole('link', { name: 'Mở bài Lunch plan', exact: true }).click()
  await expect(page).toHaveURL(/lessons\/dictation\/lunch-plan$/)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const input = page.getByRole('textbox', { name: 'Câu trả lời' })
  const fit = () =>
    expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const shot = async (step: string) => {
    await fit()
    await page.evaluate(() => {
      window.scrollTo(0, 0)
      return document.fonts.ready
    })
    await page.screenshot({
      path: 'test-results/screenshots/study-' + size + '-' + step + '.png',
      fullPage: !isMobile,
      scale: 'css',
      animations: 'disabled',
    })
  }
  await expect(input).toBeVisible()
  await expect(page.getByText('We meet at noon.')).toHaveCount(0)
  const audio = page.locator('.ds-room audio')
  await expect(audio).toHaveCount(1)
  await expect.poll(() => audio.evaluate((a) => (a as HTMLAudioElement).duration)).toBeCloseTo(6.1, 2)
  await shot('room')
  if (isMobile) {
    const bottom = await button('Kiểm tra').evaluate((el) => el.getBoundingClientRect().bottom)
    const navigation = await page.locator('.bottom-tabs').evaluate((el) => el.getBoundingClientRect().top)
    expect(bottom).toBeLessThan(navigation)
  }
  if (!isMobile) {
    await page.setViewportSize({ width: 1920, height: 1080 })
    await fit()
    await page.setViewportSize({ width: 1366, height: 960 })
  }
  await button('Cài đặt luyện tập').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await shot('settings')
  await button('Xong').click()
  const seek = page.getByRole('slider', { name: 'Tua bài nghe' })
  const setTime = async (ms: number) =>
    seek.evaluate((el, t) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      set.call(el, String(t))
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, ms)
  await setTime(2700)
  await expect(page.locator('.ds-cues [aria-current=time]')).toHaveCount(0)
  await setTime(2900)
  await expect(button('Chọn câu 2')).toHaveAttribute('aria-current', 'time')
  await page.keyboard.press('Control+ArrowLeft')
  await expect(button('Chọn câu 1')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Control+ArrowRight')
  await expect(button('Chọn câu 2')).toHaveAttribute('aria-pressed', 'true')
  const speed = page.getByLabel('Tốc độ phát')
  await speed.selectOption('0.5')
  await button('Câu trước').click()
  await expect(audio).toHaveJSProperty('playbackRate', 0.5)
  await speed.selectOption('2')
  await button('Lặp câu').click()
  await button('Phát câu tiếp theo').click()
  await button('Câu trước').click()
  await expect(audio).toHaveJSProperty('playbackRate', 2)
  await expect(audio).toHaveJSProperty('paused', false)
  await expect.poll(() => audio.evaluate((a) => (a as HTMLAudioElement).currentTime)).toBeGreaterThan(1.5)
  await expect.poll(() => audio.evaluate((a) => (a as HTMLAudioElement).currentTime)).toBeLessThan(1.5)
  await expect(audio).toHaveJSProperty('paused', false)
  await button('Lặp câu').click()
  await expect(audio).toHaveJSProperty('paused', true)
  await expect.poll(() => audio.evaluate((a) => (a as HTMLAudioElement).currentTime)).toBeCloseTo(2.7, 2)
  await input.fill('We meet noon')
  await button('Chọn câu 2').click()
  await button('Chọn câu 1').click()
  await expect(input).toHaveValue('We meet noon')
  await page.getByLabel(/Ghi chú riêng/).fill('Review at + time')
  await button('Lưu ghi chú').click()
  await expect(button('Đã lưu')).toBeVisible()
  const payloads: { clientKey: string }[] = []
  await page.route('**/sessions/*/attempts', async (route) => {
    payloads.push(route.request().postDataJSON())
    if (payloads.length === 1) {
      const response = await route.fetch()
      expect(response.status()).toBe(200)
      await route.abort('failed')
    } else await route.continue()
  })
  await button('Kiểm tra').click()
  await expect(button('Gửi lại')).toBeVisible()
  await expect(input).toHaveValue('We meet noon')
  await page.reload()
  await expect(input).toHaveValue('We meet noon')
  await button('Gửi lại').click()
  await expect(page.locator('.ds-score')).toHaveText('75%')
  await expect(page.locator('.ds-diff [data-kind=missing]')).toContainText('at')
  expect(payloads[0]).toEqual(payloads[1])
  await expect(page.locator('.ds-count')).toContainText('1 / 2')
  await shot('feedback')
  await button('Làm lại').click()
  await button('Mở từ 4').click()
  await expect(button('noon')).toBeDisabled()
  await input.fill('WE MEET AT NOON!')
  await button('Kiểm tra').click()
  await expect(page.locator('.ds-score')).toHaveText('75%')
  await expect(page.locator('.ds-diff [data-kind=hint]')).toContainText('noon')
  expect(payloads[2].clientKey).not.toBe(payloads[0].clientKey)
  await page.goto('/dashboard')
  await page.getByRole('link', { name: 'Tiếp tục học' }).click()
  await expect(page).toHaveURL(new RegExp(url + '$'))
  await expect(button('Chọn câu 2')).toHaveAttribute('aria-pressed', 'true')
  await button('Chọn câu 1').click()
  await expect(page.getByLabel(/Ghi chú riêng/)).toHaveValue('Review at + time')
  await button('Câu tiếp theo').click()
  await input.fill('Please bring a notebook.')
  await input.press('Enter')
  await expect(page.locator('.ds-score')).toHaveText('100%')
  await button('Xem kết quả').click()
  await expect(page.locator('.ds-stats')).toContainText('88%')
  await expect(page.locator('.ds-results>button').first()).toContainText('2 lần')
  await shot('result')
  await button('Làm lại bài').click()
  await expect(page.locator('.ds-count')).toContainText('0 / 2')
  await expect(input).toHaveValue('')
})
