import { expect, test } from '@playwright/test'

import { register } from './learner'
test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith('Home filters')) {
    await register(page)
    await expect(page.locator('.fish-home .catalog-card')).toHaveCount(4)
    return
  }
  await page.goto('/dashboard')
  await page.getByLabel('Email', { exact: true }).fill('demo@luma.local')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.LUMA_DEMO_PASSWORD || 'LumaDemo!2026')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveTitle('Trang chủ · Fish English')
  await expect(page.locator('.fish-home .catalog-card')).toHaveCount(4)
})

test('Home navigation, daily goal, active lesson, and shortcuts', async ({ page, isMobile }) => {
  const nav = page.getByRole('navigation', { name: isMobile ? 'Điều hướng nhanh' : 'Điều hướng chính' })
  await expect(nav.getByRole('link', { name: 'Trang chủ', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(nav.getByRole('link', { name: 'Hôm nay', exact: true })).toHaveCount(0)
  await expect(page.getByRole('progressbar', { name: 'Tiến độ mục tiêu trong ngày' })).toBeVisible()
  await expect(page.locator('.home-week li')).toHaveCount(7)
  await expect(page.locator('.home-week [aria-current="date"]')).toHaveCount(1)
  await expect(page.locator('.home-skills a')).toHaveCount(6)
  await page.getByRole('button', { name: 'Xem thêm', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Ôn thẻ từ', exact: true })).toHaveAttribute(
    'href',
    '/review/cards',
  )
  await page.getByRole('button', { name: 'Thu gọn', exact: true }).click()
  await expect(page.locator('#more-practice')).toBeHidden()
  // No invented progress for demo accounts. Open a real session before resuming it.
  await page.goto('/lessons/dictation/coffee')
  await expect(page.locator('.ds-count')).toBeVisible()
  await page.goto('/dashboard')
  const resume = page.getByRole('link', { name: 'Tiếp tục học', exact: true })
  await expect(resume).toHaveAttribute('href', /\/lessons\/(dictation|shadowing)\//)
  await resume.click()
  await expect(page.locator('.ds-count')).toBeVisible()
  await page.locator('.brand:visible').first().click()
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.getByRole('link', { name: 'Vào ôn tập', exact: true }).click()
  await expect(page).toHaveURL(/\/review$/)
  await expect(page.locator('.lx-review-intro')).toBeVisible()
})

test('Home filters by CEFR and bookmarks, then adds a word to the account notebook', async ({ page }) => {
  const buttons = page.getByRole('group', { name: 'Lọc bài học' })
  const level = buttons.getByRole('button', { name: /^Trình độ/ })
  const cefr = (await level.innerText()).split(' ').at(-1)!
  await page.getByRole('button', { name: 'Lưu A weekend in London', exact: true }).click()
  await buttons.getByRole('button', { name: 'Đã lưu' }).click()
  await expect(page.locator('.catalog-card')).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Xem thư viện' })).toHaveAttribute('href', '/topics?saved=1')
  await page.getByRole('button', { name: 'Bỏ lưu A weekend in London' }).click()
  await expect(page.getByText(/Bạn chưa lưu bài nào/)).toBeVisible()
  await level.click()
  await expect(page.getByRole('link', { name: 'Xem thư viện' })).toHaveAttribute(
    'href',
    '/topics?level=' + cefr,
  )
  await expect(page.locator('.home-filters [aria-pressed=true]')).toHaveText('Trình độ ' + cefr)
  await expect(page.locator('.catalog-card, .home-empty').first()).toBeVisible()
  for (const badge of await page.locator('.catalog-card .level-chip').allTextContents())
    expect(badge).toBe(cefr)
  const term = page.locator('.home-word-line strong')
  const first = await term.innerText()
  await page.getByRole('button', { name: 'Từ tiếp theo' }).click()
  await expect(term).not.toHaveText(first)
  await page.getByRole('button', { name: 'Từ trước' }).click()
  await expect(term).toHaveText(first)
  await page.getByRole('button', { name: 'Thêm vào sổ tay' }).click()
  await page.getByRole('link', { name: /Mở sổ tay/ }).click()
  await expect(page).toHaveURL(/\/my-vocabulary$/)
  await expect(page.getByTestId('saved-words').getByText(first, { exact: true })).toBeVisible()
})

test('Home previews one lesson at a time and pages through recommendations', async ({ page }) => {
  const shelf = page.getByRole('region', { name: 'Bài học cho bạn' })
  const london = shelf.locator('.shelf-card').filter({ hasText: 'A weekend in London' })
  const office = shelf.locator('.shelf-card').filter({ hasText: 'Small talk at work' })
  const audio = london.locator('audio')
  await london.getByRole('button', { name: /^Nghe thử/ }).click()
  await expect.poll(() => audio.evaluate((element) => element.currentTime)).toBeGreaterThan(0)
  await london.getByRole('button', { name: /^Tạm dừng/ }).click()
  await expect(audio).toHaveJSProperty('paused', true)
  await london.getByRole('button', { name: /^Nghe thử/ }).click()
  await expect(audio).toHaveJSProperty('paused', false)
  await office.getByRole('button', { name: /^Nghe thử/ }).click()
  await expect(office.locator('audio')).toHaveJSProperty('paused', false)
  await expect(audio).toHaveJSProperty('paused', true)
  await shelf.getByRole('button', { name: 'Nhóm bài tiếp theo' }).click()
  await expect(london).toHaveCount(0)
  await expect(shelf.getByRole('link', { name: 'Mở bài The last train home' })).toHaveAttribute(
    'href',
    '/practice/the-last-train-home',
  )
  await shelf.getByRole('button', { name: 'Nhóm bài trước' }).click()
  await expect(audio).toHaveJSProperty('paused', true)
  await london.getByRole('link', { name: /^Mở bài/ }).click()
  await expect(page).toHaveURL(/\/lessons\/a-weekend-in-london$/)
})

test('Home fits phone, tablet, laptop and widescreen without covering the final action', async ({
  page,
  isMobile,
}) => {
  await page.evaluate(() => document.fonts.ready)
  const widths = isMobile
    ? [320, 360, 375, 390, 414, 540, 600, 760]
    : [761, 820, 960, 1024, 1120, 1280, 1366, 1440, 1500, 1920]
  for (const width of widths) {
    const height = isMobile ? 844 : 1000
    await page.setViewportSize({ width, height })
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
    expect(fits, 'width ' + width).toBeTruthy()
    await expect(page.locator('.home-frog-stage')).toBeVisible()
    await expect(page.locator('.frog-speech-text')).toHaveText('Tôi ước gì mình bớt đẳng cấp hơn 1 chút')
    if (isMobile) {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await expect
        .poll(async () =>
          page.evaluate(
            () =>
              document.querySelector('.home-battle .home-start')!.getBoundingClientRect().bottom <=
              document.querySelector('.bottom-tabs')!.getBoundingClientRect().top,
          ),
        )
        .toBe(true)
    }
    if (width === 390 || width === 1500) {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({
        path: 'test-results/screenshots/fish-home-' + width + '.png',
        fullPage: !isMobile,
        scale: 'css',
        animations: 'disabled',
      })
    }
  }
})

test('Home keeps the original frog when changing greetings, with separate logo and onboarding art', async ({
  page,
  isMobile,
}) => {
  const logo = page.locator('.brand:visible .brand-mascot').first()
  await expect(logo).toHaveAttribute('src', '/assets/frog-logo.png')
  await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/assets/frog-icon.png')
  const frog = page.getByRole('button', { name: 'Đổi câu thoại của ếch' })
  const portrait = frog.locator('image')
  const src = '/assets/home-frog-original.png'
  await expect(frog.locator('.frog-mascot')).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate((url) => performance.getEntriesByName(new URL(url, location.href).href).length, src),
    )
    .toBeGreaterThan(0)
  for (const greeting of ['Tôi ước gì mình bớt đẳng cấp hơn 1 chút', 'Để sống hòa bình thì tốt biết bao']) {
    await expect(portrait).toHaveAttribute('href', src)
    await expect(frog.locator('.frog-speech-text')).toHaveText(greeting)
    await frog.click()
  }
  await expect(frog.locator('.frog-speech-text')).toHaveText('Tôi ước gì mình bớt đẳng cấp hơn 1 chút')
  await frog.press('Enter')
  await expect(frog.locator('.frog-speech-text')).toHaveText('Để sống hòa bình thì tốt biết bao')
  await expect(portrait).toHaveAttribute('href', src)
  await page.locator('.home-welcome').screenshot({
    path: 'test-results/screenshots/frog-home-' + (isMobile ? 'mobile' : 'desktop') + '.png',
    scale: 'css',
    animations: 'disabled',
  })
  await page.goto('/onboarding')
  await expect(page.locator('.onboard-mascot')).toHaveAttribute('data-pose', 'shocked')
  await page.getByRole('button', { name: /Tiếng Anh công việc/ }).click()
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  await expect(page.locator('.onboard-mascot')).toHaveAttribute('data-pose', 'graduate')
})
