import { test, expect } from '@playwright/test'

test('shows the campus agenda at the root url', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('Agenda du campus')
})
