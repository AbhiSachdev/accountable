import type { ContactPage, OrganizationPage } from '../frontend/src/lib/types'
import { bodyRows, expect, openPage, row, test, unique } from './fixtures'

test('add, find by search, sort by name, edit, and delete one with no deals, which keeps its contacts', async ({
  page,
  api,
}) => {
  const name = unique('Zephyr Test Co')
  await page.goto('/')
  await openPage(page, 'Organizations')

  await page.getByRole('button', { name: 'Add organization' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add organization' })
  await dialog.getByLabel('Name').fill(name)
  await dialog.getByLabel('Industry').fill('Testing')
  await dialog.getByLabel('Website').fill('zephyr.example')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(row(page, name)).toBeVisible()

  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('zephyr test')
  await expect(bodyRows(page)).toHaveCount(1)
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('')

  const names = (await api.get<{ name: string }[]>('/organizations'))
    .map((o) => o.name)
    .sort((a, b) => a.localeCompare(b))
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(bodyRows(page).first()).toContainText(names[0])
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(bodyRows(page).first()).toContainText(names[names.length - 1])

  await page.getByRole('button', { name: `Edit ${name}` }).click()
  const edit = page.getByRole('dialog', { name: 'Edit organization' })
  await edit.getByLabel('Industry').fill('Quality assurance')
  await edit.getByRole('button', { name: 'Save' }).click()
  await expect(row(page, name)).toContainText('Quality assurance')

  const org = (await api.get<{ id: number; name: string }[]>('/organizations')).find((o) => o.name === name)!
  const contact = await api.post('/contacts', { name: unique('Kept Person'), organization_id: org.id })

  await page.getByRole('button', { name: `Delete ${name}` }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText(`Delete ${name}? Its 1 contact will be kept, with no organization.`)
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await expect(row(page, name)).toHaveCount(0)
  expect((await api.get<ContactPage>(`/contacts/${contact.id}`)).organization_id).toBeNull()
})

test('an organization with deals can’t be deleted, and the dialog says why', async ({ page, api }) => {
  const org = (await api.get<{ name: string; open_deal_count: number; id: number }[]>('/organizations')).find(
    (o) => o.name === 'Northwind Logistics',
  )!
  const { counts } = await api.get<OrganizationPage>(`/organizations/${org.id}`)
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Delete Northwind Logistics' }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText(
    `Northwind Logistics has ${counts.deals} deals, so it can't be deleted. Delete or move its deals first.`,
  )
  await expect(confirm.getByRole('button', { name: 'Delete' })).toHaveCount(0)
  await confirm.getByRole('button', { name: 'Close' }).click()
  await expect(row(page, 'Northwind Logistics')).toBeVisible()
})

test('its page shows its contacts, its deals and a timeline of both, and adds a contact and a deal with it filled in', async ({
  page,
  api,
}) => {
  const org = await api.post('/organizations', { name: unique('Orchard Labs'), industry: 'Research' })
  const contact = await api.post('/contacts', { name: unique('Olive Grant'), organization_id: org.id })
  const deal = await api.post('/deals', {
    name: unique('Lab rollout'),
    organization_id: org.id,
    contact_id: contact.id,
    stage: 'new',
    value: 9000,
    close_date: '2030-01-01',
  })
  await api.post('/activities', {
    type: 'call',
    contact_id: contact.id,
    description: 'Intro call with Olive',
    occurred_at: '2026-01-02T10:00:00',
  })
  await api.post('/activities', {
    type: 'email',
    deal_id: deal.id,
    description: 'Sent the lab proposal',
    occurred_at: '2026-01-03T10:00:00',
  })

  await page.goto('/organizations')
  await page.getByRole('link', { name: org.name }).click()
  await expect(page).toHaveURL(`/organizations/${org.id}`)
  await expect(page.getByRole('heading', { level: 1, name: org.name })).toBeVisible()
  await expect(page).toHaveTitle(`${org.name} | Accountable`)

  await expect(page.getByRole('region', { name: 'Contacts' })).toContainText(contact.name)
  await expect(page.getByRole('region', { name: 'Deals' })).toContainText(deal.name)
  const timeline = page.getByRole('region', { name: 'Timeline' })
  await expect(
    timeline
      .getByRole('listitem')
      .filter({ hasText: 'Intro call with Olive' })
      .getByRole('link', { name: contact.name }),
  ).toBeVisible()
  await expect(
    timeline.getByRole('listitem').filter({ hasText: 'Sent the lab proposal' }).getByRole('link', { name: deal.name }),
  ).toBeVisible()
  await expect(timeline.getByRole('listitem').filter({ hasText: 'Added at New' })).toBeVisible()

  await page.getByRole('button', { name: 'Add contact' }).click()
  const contactDialog = page.getByRole('dialog', { name: 'Add contact' })
  await expect(contactDialog.getByLabel('Organization')).toHaveValue(String(org.id))
  await contactDialog.getByLabel('Name').fill('Second Person')
  await contactDialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('region', { name: 'Contacts' })).toContainText('Second Person')

  await page.getByRole('button', { name: 'Add deal' }).click()
  const dealDialog = page.getByRole('dialog', { name: 'Add deal' })
  await expect(dealDialog.getByLabel('Organization')).toHaveValue(String(org.id))
  await dealDialog.getByLabel('Name').fill('Second lab deal')
  await dealDialog.getByLabel('Value ($)').fill('4000')
  await dealDialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('region', { name: 'Deals' })).toContainText('Second lab deal')
})
