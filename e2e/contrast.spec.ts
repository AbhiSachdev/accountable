import type { Page } from '@playwright/test'
import { expectReadable } from './contrast'
import { SCREENS, chooseMode, expect, test } from './fixtures'

const everything = (page: Page) => page.locator('body')

test.beforeEach(({ page }) => chooseMode(page, 'dark'))

test('all text can be read on every screen in dark mode', async ({ page }) => {
  const chartLabel = /^Mar$/m
  const fieldHint = /^Search$/m
  const timelineEntry = / ago$/m
  const columnFigure = /^Expected \$/m
  const samples: Record<string, RegExp> = {
    '/': chartLabel,
    '/organizations': fieldHint,
    '/organizations/1': timelineEntry,
    '/contacts': fieldHint,
    '/contacts/1': timelineEntry,
    '/deals': fieldHint,
    '/deals/1': timelineEntry,
    '/pipeline': columnFigure,
  }
  for (const screen of SCREENS) {
    await test.step(screen, async () => {
      await page.goto(screen)
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('switch', { name: 'Dark mode' })).toBeChecked()
      await expectReadable(everything(page), samples[screen])
    })
  }
})

test('a form with an error can be read in dark mode', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add deal' })
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog.getByText('Choose an organization')).toBeVisible()
  await expectReadable(dialog, 'Choose an organization')
})

test('a delete dialog can be read in dark mode', async ({ page }) => {
  await page.goto('/deals/1')
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog.getByRole('button', { name: 'Delete' })).toBeEnabled()
  await expectReadable(dialog, /Cancel\nDelete/)
})

test('a refused delete can be read in dark mode', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Delete Northwind Logistics' }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeVisible()
  await expectReadable(dialog, /can't be deleted/)
})

test('the message about a failed save can be read in dark mode', async ({ page, allowConsoleError }) => {
  allowConsoleError(/status of 500/)
  await page.route('**/api/activities', (route) => route.fulfill({ status: 500, json: { detail: 'boom' } }))
  await page.goto('/deals/1')
  const timeline = page.getByRole('region', { name: 'Timeline' })
  await timeline.getByLabel('Description').fill('Not saved')
  await timeline.getByRole('button', { name: 'Log activity' }).click()
  const message = page.getByRole('region', { name: /Messages/ }).getByRole('listitem')
  await expect(message).toBeVisible()
  await expectReadable(message, "Couldn't save the activity. Try again.")
})

test('a timeline’s tooltip can be read in dark mode', async ({ page }) => {
  await page.goto('/deals/1')
  await page.getByRole('region', { name: 'Timeline' }).getByRole('time').first().hover()
  await expect(page.getByRole('tooltip')).toBeAttached()
  await expectReadable(everything(page), /\d{4}, \d{1,2}:\d{2} [AP]M/)
})

test('a chart’s tooltip can be read in dark mode', async ({ page }) => {
  await page.goto('/')
  const chart = page.getByTestId('revenue-chart')
  await chart.hover()
  await expect(chart.getByText(/\$[\d,]+ won/)).toBeVisible()
  await expectReadable(chart, /\$[\d,]+ won/)
})

test('the chosen filter can be read in dark mode', async ({ page }) => {
  await page.goto('/contacts')
  const lead = page.getByRole('button', { name: /^Lead/ })
  await lead.click()
  await expect(lead).toHaveAttribute('aria-pressed', 'true')
  await expectReadable(everything(page), /Lead\n\d+/)
})

test('a search with no results can be read in dark mode', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('zzzz')
  await expectReadable(everything(page), 'Nothing matches')
})

test('a card picked up by keyboard can be read in dark mode', async ({ page }) => {
  await page.goto('/pipeline')
  await page.locator('[aria-roledescription="deal card"]').first().focus()
  await page.keyboard.press('Space')
  const hint = page.getByText('Picked up. Use the arrow keys')
  await expect(hint).toBeVisible()
  await expectReadable(everything(page), 'Picked up. Use the arrow keys')
  await page.keyboard.press('Escape')
  await expect(hint).toHaveCount(0)
})
