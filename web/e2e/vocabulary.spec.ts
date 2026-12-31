import { test, expect, type Page } from '@playwright/test'
import { register } from './learner'

async function shot(page: Page, step: string, mobile: boolean) {
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({
    path: 'test-results/screenshots/vocabulary-' + step + (mobile ? '-mobile' : '-desktop') + '.png',
    scale: 'css',
    animations: 'disabled',
  })
}

test('A sense encountered in two lessons makes one due card with two contexts', async ({
  page,
  isMobile,
}) => {
  await register(page)
  await page.goto('/lessons/shadowing/coffee')
  await page.locator('.sh-practice').getByRole('button', { name: 'like', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.lx-meaning')).toHaveCount(2)
  await shot(page, 'lookup', isMobile)
  await dialog.getByRole('button', { name: 'Lưu từ' }).first().click()
  await expect(dialog.getByText('Đã lưu câu')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('/lessons/plans-for-the-weekend')
  await page.locator('.transcript-row').getByRole('button', { name: 'like', exact: true }).click()
  await dialog.getByRole('button', { name: 'Lưu ngữ cảnh' }).click()
  await expect(dialog.getByText('Đã lưu câu')).toBeVisible()
  await page.goto('/my-vocabulary')
  const cards = page.getByTestId('saved-words').locator('article')
  await expect(cards).toHaveCount(1)
  await page.getByText('2 ngữ cảnh').click()
  await expect(cards.locator('blockquote')).toHaveCount(2)
  await shot(page, 'notebook', isMobile)
  await page.goto('/dashboard')
  await expect(page.locator('.home-due')).toContainText('1 thẻ từ đến hạn')
  await page.locator('.home-due').click()
  await expect(page.locator('.lx-flash h2')).toHaveText('like')
  await expect(page.locator('.lx-flash blockquote')).toContainText('like')
  await page.getByRole('link', { name: 'Xem nghĩa' }).click()
  await expect(page.locator('.lx-ratings')).toBeVisible()
  await shot(page, 'review', isMobile)
  if (isMobile) {
    const bottom = await page.locator('.lx-ratings').evaluate((el) => el.getBoundingClientRect().bottom)
    const top = await page.locator('.bottom-tabs').evaluate((el) => el.getBoundingClientRect().top)
    expect(bottom).toBeLessThanOrEqual(top)
  }
  await page.getByRole('button', { name: /Thường/ }).click()
  await expect(page.locator('.lx-complete')).toContainText('Đã ôn 1 thẻ')
  await page.reload()
  await expect(page.locator('.lx-complete')).toContainText('Không còn thẻ đến hạn')
  await page.goto('/dashboard')
  await expect(page.locator('.home-goal')).toBeVisible()
  await expect(page.locator('.home-due')).toHaveCount(0)
})

test('Concurrent tabs synchronize one schedule and saved private decks persist', async ({
  page,
  context,
  isMobile,
}) => {
  await register(page)
  await page.goto('/dictionary?q=book')
  await expect(page.locator('.lx-meaning')).toHaveCount(2)
  await page.locator('.lx-meaning').first().getByRole('button', { name: 'Lưu từ' }).click()
  await expect(page.locator('.lx-saved')).toHaveCount(1)
  await page.goto('/vocabulary')
  await expect(page.locator('.lx-deck')).toHaveCount(9)
  await shot(page, 'decks', isMobile)
  await page.getByRole('button', { name: 'Tạo bộ thẻ' }).click()
  const modal = page.getByRole('dialog')
  await modal.getByLabel('Tên bộ thẻ').fill('Books for summer')
  await modal.locator('.lx-pick input').first().check()
  await modal.getByRole('button', { name: 'Tạo bộ riêng tư' }).click()
  await expect(page.locator('.lx-deck-head')).toContainText('Books for summer')
  await page.reload()
  await expect(page.locator('.lx-item')).toHaveCount(1)
  const second = await context.newPage()
  for (const tab of [page, second]) {
    await tab.goto('/review/cards')
    await tab.getByRole('link', { name: 'Xem nghĩa' }).click()
    await expect(tab.locator('.lx-ratings')).toBeVisible()
  }
  await page.getByRole('button', { name: /Dễ/ }).click()
  await expect(page.locator('.lx-complete')).toContainText('Đã ôn 1 thẻ')
  await second.getByRole('button', { name: /Khó/ }).click()
  await expect(second.locator('.lx-notice')).toContainText('thiết bị khác')
  await expect(second.locator('.lx-complete')).toContainText('Không còn thẻ')
  await second.close()
  await page.goto('/vocabulary/conversation')
  await page.getByRole('button', { name: 'Lưu cả bộ' }).click()
  await expect(page.locator('.lx-deck-head')).toContainText('Đã lưu 10/10')
  await page.goto('/review')
  await expect(page.locator('.lx-review-intro')).toContainText('10 thẻ đến hạn')
})
