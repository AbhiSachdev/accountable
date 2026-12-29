import type { DealPage, OrganizationPage } from '../frontend/src/lib/types'
import { bodyRows, expect, openPage, row, test, unique } from './fixtures'

test('add a lead, a qualified contact and a customer, then search, sort, edit and delete', async ({ page, api }) => {
  const tag = unique('Pat')
  await page.goto('/')
  await openPage(page, 'Contacts')

  for (const [status, label] of [
    ['lead', 'Lead'],
    ['qualified', 'Qualified'],
    ['customer', 'Customer'],
  ]) {
    await page.getByRole('button', { name: 'Add contact' }).click()
    const dialog = page.getByRole('dialog', { name: 'Add contact' })
    await dialog.getByLabel('Name').fill(`${tag} ${label}`)
    await dialog.getByLabel('Email').fill(`pat.${status}@example.com`)
    await dialog.getByLabel('Organization').selectOption({ label: 'Atlas Freight' })
    await dialog.getByLabel('Status').selectOption(status)
    await dialog.getByRole('button', { name: 'Save' }).click()
    await expect(dialog).toBeHidden()
    await expect(row(page, `${tag} ${label}`)).toContainText(label)
  }

  await page.getByRole('searchbox', { name: 'Search contacts' }).fill(tag)
  await expect(bodyRows(page)).toHaveCount(3)
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(bodyRows(page).first()).toContainText(`${tag} Customer`)
  await page.getByRole('button', { name: 'Name', exact: true }).click()
  await expect(bodyRows(page).first()).toContainText(`${tag} Qualified`)

  await page.getByRole('button', { name: `Edit ${tag} Lead` }).click()
  const edit = page.getByRole('dialog', { name: 'Edit contact' })
  await edit.getByLabel('Job title').fill('Buyer')
  await edit.getByRole('button', { name: 'Save' }).click()
  await expect(row(page, `${tag} Lead`)).toContainText('Buyer')

  await page.getByRole('button', { name: `Delete ${tag} Lead` }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await expect(row(page, `${tag} Lead`)).toHaveCount(0)
  expect((await api.get<{ name: string }[]>('/contacts')).some((c) => c.name === `${tag} Lead`)).toBe(false)
})

test('deleting a contact says how many activities go and deals are kept, then does it', async ({ page, api }) => {
  const name = unique('Gone Person')
  const contact = await api.post('/contacts', { name })
  const deal = await api.post('/deals', {
    name: unique('Kept deal'),
    organization_id: 1,
    contact_id: contact.id,
    stage: 'new',
    value: 5000,
    close_date: '2030-01-01',
  })
  for (const description of ['First call', 'Second call']) {
    await api.post('/activities', {
      type: 'call',
      contact_id: contact.id,
      description,
      occurred_at: '2026-01-01T10:00:00',
    })
  }

  await page.goto('/contacts')
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill(name)
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText(
    `Delete ${name}? This also deletes 2 activities. 1 deal will be kept, with no main contact.`,
  )
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('alertdialog')).toBeHidden()
  await expect(row(page, name)).toHaveCount(0)
  expect((await api.get<DealPage>(`/deals/${deal.id}`)).contact).toBeNull()
})

test('the status chips filter the table and show counts', async ({ page, api }) => {
  const contacts = await api.get<{ status: string }[]>('/contacts')
  const count = (status: string) => contacts.filter((c) => c.status === status).length
  await page.goto('/contacts')
  const chips = page.getByRole('group', { name: 'Filter by status' })
  await expect(chips.getByRole('button', { name: `All ${contacts.length}` })).toBeVisible()
  await chips.getByRole('button', { name: `Customer ${count('customer')}` }).click()
  await expect(bodyRows(page)).toHaveCount(count('customer'))
  await expect(chips.getByRole('button', { name: `Customer ${count('customer')}` })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await chips.getByRole('button', { name: `Lead ${count('lead')}` }).click()
  await expect(bodyRows(page)).toHaveCount(count('lead'))
  for (const cell of await bodyRows(page).all()) await expect(cell).toContainText('Lead')
})

test('its page shows its organization as a link and its deals, with email and phone as mailto: and tel: links', async ({
  page,
  api,
}) => {
  const contact = await api.post('/contacts', {
    name: unique('Mira Lane'),
    email: 'mira@lane.example',
    phone: '(212) 555-0199',
    organization_id: 1,
  })
  const deal = await api.post('/deals', {
    name: unique('Mira deal'),
    organization_id: 1,
    contact_id: contact.id,
    stage: 'qualified',
    value: 3000,
    close_date: '2030-01-01',
  })
  const org = await api.get<OrganizationPage>(`/organizations/1`)

  await page.goto('/contacts')
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill(contact.name)
  await expect(row(page, contact.name).getByRole('link', { name: 'mira@lane.example' })).toHaveAttribute(
    'href',
    'mailto:mira@lane.example',
  )
  await expect(row(page, contact.name).getByRole('link', { name: '(212) 555-0199' })).toHaveAttribute(
    'href',
    'tel:(212) 555-0199',
  )
  await row(page, contact.name).getByText('Qualified').or(row(page, contact.name).getByText('Lead')).first().click()
  await expect(page).toHaveURL(`/contacts/${contact.id}`)

  const details = page.getByRole('region', { name: 'Details' })
  await expect(details.getByRole('link', { name: org.name })).toHaveAttribute('href', `/organizations/${org.id}`)
  await expect(details.getByRole('link', { name: 'mira@lane.example' })).toHaveAttribute(
    'href',
    'mailto:mira@lane.example',
  )
  await expect(details.getByRole('link', { name: '(212) 555-0199' })).toHaveAttribute('href', 'tel:(212) 555-0199')
  await expect(page.getByRole('region', { name: 'Deals' }).getByRole('link', { name: deal.name })).toBeVisible()
})
