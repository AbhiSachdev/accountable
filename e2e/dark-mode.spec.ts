import type { Page } from '@playwright/test'
import { expect, openPage, test } from './fixtures'

const darkMode = (page: Page) => page.getByRole('switch', { name: 'Dark mode' })

async function expectDark(page: Page) {
  await expect(darkMode(page)).toBeChecked()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
}

async function expectLight(page: Page) {
  await expect(darkMode(page)).not.toBeChecked()
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 244, 245)')
}

test('the switch turns dark mode on in every section, and the choice is remembered after a reload', async ({
  page,
}) => {
  await page.goto('/')
  await expectLight(page)
  await darkMode(page).click()
  await expectDark(page)
  for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline']) {
    await openPage(page, name)
    await expectDark(page)
  }
  await page.reload()
  await expectDark(page)

  await darkMode(page).click()
  await expectLight(page)
  await page.reload()
  await expectLight(page)
})

test('starts in light mode even when the computer prefers dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expectLight(page)
})

test('opens in dark mode with no flash of light mode while the app loads', async ({ page }) => {
  await page.goto('/')
  await darkMode(page).click()

  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/src/main.tsx*', async (route) => {
    await held
    await route.continue()
  })
  await page.reload({ waitUntil: 'commit' })
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await expect(page.locator('#root')).toBeEmpty()

  release()
  await expectDark(page)
})

test('what’s typed in "Log activity" is still there after switching', async ({ page }) => {
  await page.goto('/deals/1')
  const description = page.getByRole('region', { name: 'Timeline' }).getByLabel('Description')
  await description.fill('Half a thought')
  await darkMode(page).click()
  await expectDark(page)
  await expect(description).toHaveValue('Half a thought')
})
