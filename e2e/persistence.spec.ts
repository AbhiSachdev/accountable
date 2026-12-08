import { execSync } from 'node:child_process'
import { expect, row, test, unique } from './fixtures'

test('a new record and an edit are still there after a refresh', async ({ page }) => {
  const name = unique('Refresh Ltd')
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill(name)
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await page.getByRole('dialog').getByLabel('Industry').fill('Kept industry')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(row(page, name)).toContainText('Kept industry')
  await page.reload()
  await expect(row(page, name)).toContainText('Kept industry')
})

test('npm run seed brings back the sample data, and an added record is gone', async ({ page, api }) => {
  const name = unique('Before reset')
  await api.post('/organizations', { name })
  await page.goto('/organizations')
  await expect(row(page, name)).toBeVisible()

  execSync('npm run seed', { env: { ...process.env, ACCOUNTABLE_DB: 'data/e2e.db' }, stdio: 'ignore' })

  await page.reload()
  await expect(row(page, 'Northwind Logistics')).toBeVisible()
  await expect(row(page, name)).toHaveCount(0)
})
