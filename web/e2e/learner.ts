import { expect, type Page } from '@playwright/test'
export async function register(page: Page) {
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
