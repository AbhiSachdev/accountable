import { expect, openPage, test } from './fixtures'

test('the sidebar has the five sections, and each opens its page with its tab title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Dashboard | Accountable')
  const nav = page.getByRole('navigation')
  for (const name of ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline']) {
    await expect(nav.getByRole('link', { name })).toBeVisible()
  }
  for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline']) {
    await openPage(page, name)
    await expect(page).toHaveTitle(`${name} | Accountable`)
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page')
  }
})

const LOAD_FAILED = "Couldn't load the data. Check the app is running, then try again."

test('when a list can’t be loaded, one message says so', async ({ page, allowConsoleError }) => {
  allowConsoleError(/status of 500/)
  await page.route('**/api/{dashboard,organizations,contacts}', (route) =>
    route.fulfill({ status: 500, json: { detail: 'boom' } }),
  )
  await page.goto('/')
  await expect(page.getByRole('region', { name: /Messages/ }).getByText(LOAD_FAILED)).toHaveCount(1)
})

test('a record that can’t be loaded is not called deleted', async ({ page, allowConsoleError }) => {
  allowConsoleError(/status of 500/)
  await page.route('**/api/deals/1', (route) => route.fulfill({ status: 500, json: { detail: 'boom' } }))
  await page.goto('/deals/1')
  await expect(page.getByRole('region', { name: /Messages/ }).getByText(LOAD_FAILED)).toBeVisible()
  await expect(page.getByText(/doesn't exist/)).toHaveCount(0)
})

test('a deleted record still says it doesn’t exist, with no load message', async ({ page, allowConsoleError }) => {
  allowConsoleError(/status of 404/)
  await page.goto('/deals/999999')
  await expect(page.getByText("This deal doesn't exist. It may have been deleted.")).toBeVisible()
  await expect(page.getByText(LOAD_FAILED)).toHaveCount(0)
})
