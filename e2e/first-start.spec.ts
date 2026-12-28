import { expect, test } from './fixtures'

test('lands on the dashboard with a greeting, and every section shows sample data', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Dashboard | Accountable')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /^Good (morning|afternoon|evening)\. [A-Z][a-z]+day, [A-Z][a-z]+ \d{1,2}$/,
  )

  await expect(page.getByRole('list', { name: 'Overdue' }).getByRole('listitem').first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Next 7 days' }).getByRole('listitem').first()).toBeVisible()
  await expect(page.getByRole('link', { name: /^Expected revenue/ })).toContainText(/\$[1-9]/)
  await expect(page.getByRole('link', { name: /^Revenue won/ })).toContainText(/\$[1-9]/)
  await expect(page.getByRole('link', { name: /^Win rate/ })).toContainText(/\d+%/)
  await expect(page.getByRole('region', { name: 'The last 12 months' }).locator('.recharts-area-curve')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Pipeline funnel' }).getByRole('listitem')).toHaveCount(5)
  await expect(page.getByRole('list', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(10)
})
