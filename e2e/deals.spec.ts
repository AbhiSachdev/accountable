import { bodyRows, expect, openPage, row, test, todayIso, unique } from './fixtures'

test('a deal can’t be saved without an organization', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add deal' })
  await dialog.getByLabel('Name').fill('No home deal')
  await dialog.getByLabel('Value ($)').fill('1000')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog.getByText('Choose an organization')).toBeVisible()
  await expect(dialog).toBeVisible()
})

test('add, search, sort, edit and delete a deal, with its activity count', async ({ page, api }) => {
  const name = unique('Zulu rollout')
  await page.goto('/')
  await openPage(page, 'Deals')

  await page.getByRole('button', { name: 'Add deal' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add deal' })
  await dialog.getByLabel('Name').fill(name)
  await dialog.getByLabel('Organization').selectOption({ label: 'Atlas Freight' })
  await dialog.getByLabel('Value ($)').fill('12500')
  await dialog.getByLabel('Stage').selectOption('proposal')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(row(page, name)).toContainText('$12,500')
  await expect(row(page, name)).toContainText('50%')

  await page.getByRole('searchbox', { name: 'Search deals' }).fill('atlas freight')
  const atlas = (await api.get<{ organization_name: string }[]>('/deals')).filter(
    (d) => d.organization_name === 'Atlas Freight',
  )
  await expect(bodyRows(page)).toHaveCount(atlas.length)
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('')

  const values = (await api.get<{ value: number }[]>('/deals')).map((d) => d.value)
  await page.getByRole('button', { name: 'Value', exact: true }).click()
  await page.getByRole('button', { name: 'Value', exact: true }).click()
  const top = Math.max(...values).toLocaleString('en-US')
  const bottom = Math.min(...values).toLocaleString('en-US')
  const first = await bodyRows(page).first().textContent()
  expect(first?.includes(`$${top}`) || first?.includes(`$${bottom}`)).toBe(true)

  await page.getByRole('button', { name: `Edit ${name}` }).click()
  const edit = page.getByRole('dialog', { name: 'Edit deal' })
  await edit.getByLabel('Value ($)').fill('15000')
  await edit.getByRole('button', { name: 'Save' }).click()
  await expect(row(page, name)).toContainText('$15,000')

  const deal = (await api.get<{ id: number; name: string }[]>('/deals')).find((d) => d.name === name)!
  await api.post('/activities', {
    type: 'note',
    deal_id: deal.id,
    description: 'A note',
    occurred_at: '2026-01-01T10:00:00',
  })
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText(`Delete ${name}? This also deletes 2 activities.`)
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await expect(row(page, name)).toHaveCount(0)
})

test('a late deal shows the Late tag in the table', async ({ page, api }) => {
  const today = todayIso()
  const deals = await api.get<{ name: string; stage: string; close_date: string }[]>('/deals')
  const late = deals.filter(
    (d) => ['new', 'qualified', 'proposal', 'negotiation'].includes(d.stage) && d.close_date < today,
  )
  expect(late.length).toBeGreaterThan(0)
  await page.goto('/deals')
  for (const deal of late) await expect(row(page, deal.name).getByText('Late', { exact: true })).toBeVisible()
  await expect(page.locator('tbody').getByText('Late', { exact: true })).toHaveCount(late.length)
})

test('changing the stage in the form updates the probability, and the deal tops its new column', async ({
  page,
  api,
}) => {
  const name = unique('Stage change deal')
  const deal = await api.post('/deals', {
    name,
    organization_id: 1,
    stage: 'new',
    value: 7000,
    close_date: '2030-01-01',
  })
  await page.goto('/deals')
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  const edit = page.getByRole('dialog', { name: 'Edit deal' })
  await edit.getByLabel('Stage').selectOption('negotiation')
  await expect(edit.getByLabel('Probability (%)')).toHaveValue('75')
  await edit.getByRole('button', { name: 'Save' }).click()
  await expect(row(page, name)).toContainText('Negotiation')
  await expect(row(page, name)).toContainText('75%')
  const negotiation = (await api.get<{ id: number; stage: string; position: number }[]>('/deals')).filter(
    (d) => d.stage === 'negotiation',
  )
  expect(negotiation.find((d) => d.position === 0)?.id).toBe(deal.id)
})

test('its page shows the six stages with its own marked, and deleting it there goes back to Deals', async ({
  page,
  api,
}) => {
  const deal = await api.post('/deals', {
    name: unique('Page deal'),
    organization_id: 1,
    stage: 'proposal',
    value: 2000,
    close_date: '2030-01-01',
  })
  await page.goto(`/deals/${deal.id}`)
  const stages = page.getByRole('list', { name: 'Stages' }).getByRole('listitem')
  await expect(stages).toHaveText(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
  await expect(stages.nth(2)).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('[aria-current="step"]')).toHaveCount(1)

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText(`Delete ${deal.name}? This also deletes 1 activity.`)
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL('/deals')
  await expect(row(page, deal.name)).toHaveCount(0)
})
