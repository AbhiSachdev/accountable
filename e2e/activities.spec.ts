import { expect, test, todayIso, unique, type Api } from './fixtures'

async function dealWithContact(api: Api) {
  const org = await api.post('/organizations', { name: unique('Timeline Co') })
  const contact = await api.post('/contacts', { name: unique('Tess Lin'), organization_id: org.id })
  const deal = await api.post('/deals', {
    name: unique('Timeline deal'),
    organization_id: org.id,
    contact_id: contact.id,
    stage: 'new',
    value: 5000,
    close_date: '2030-01-01',
  })
  return { org, contact, deal }
}

test('an activity logged on a contact tops its timeline', async ({ page, api }) => {
  const contact = await api.post('/contacts', { name: unique('Logan Pike') })
  await api.post('/activities', {
    type: 'note',
    contact_id: contact.id,
    description: 'An older note',
    occurred_at: '2026-01-01T10:00:00',
  })
  await page.goto(`/contacts/${contact.id}`)

  const timeline = page.getByRole('region', { name: 'Timeline' })
  await timeline.getByRole('radiogroup', { name: 'Type' }).getByText('Call').click()
  await expect(timeline.getByRole('radio', { name: 'Call' })).toBeChecked()
  await timeline.getByLabel('Description').fill('Called about the renewal')
  await timeline.getByRole('button', { name: 'Log activity' }).click()
  await expect(timeline.getByRole('listitem').first()).toContainText('Called about the renewal')
  await expect(timeline.getByRole('listitem').nth(1)).toContainText('An older note')
  await expect(timeline.getByLabel('Description')).toHaveValue('')
})

test('an activity logged on a deal shows on the deal, its main contact and its organization', async ({ page, api }) => {
  const { org, contact, deal } = await dealWithContact(api)
  await page.goto(`/deals/${deal.id}`)
  const timeline = page.getByRole('region', { name: 'Timeline' })
  await timeline.getByLabel('Description').fill('Shared the rollout plan')
  await timeline.getByRole('button', { name: 'Log activity' }).click()
  await expect(timeline.getByRole('listitem').first()).toContainText('Shared the rollout plan')

  await page.getByRole('region', { name: 'Details' }).getByRole('link', { name: contact.name }).click()
  await expect(page).toHaveURL(`/contacts/${contact.id}`)
  const onContact = timeline.getByRole('listitem').filter({ hasText: 'Shared the rollout plan' })
  await expect(onContact.getByRole('link', { name: deal.name })).toBeVisible()

  await page.getByRole('region', { name: 'Details' }).getByRole('link', { name: org.name }).click()
  await expect(page).toHaveURL(`/organizations/${org.id}`)
  await expect(
    timeline
      .getByRole('listitem')
      .filter({ hasText: 'Shared the rollout plan' })
      .getByRole('link', { name: deal.name }),
  ).toBeVisible()
})

test('edit and delete an activity. Stage entries have no edit or delete', async ({ page, api }) => {
  const { deal } = await dealWithContact(api)
  await page.goto(`/deals/${deal.id}`)
  const timeline = page.getByRole('region', { name: 'Timeline' })
  const stageEntry = timeline.getByRole('listitem').filter({ hasText: 'Added at New' })
  await expect(stageEntry).toBeVisible()
  await expect(stageEntry.getByRole('button')).toHaveCount(0)

  await timeline.getByLabel('Description').fill('First draft of a note')
  await timeline.getByRole('button', { name: 'Log activity' }).click()
  const entry = timeline.getByRole('listitem').filter({ hasText: 'First draft of a note' })
  await entry.getByRole('button', { name: 'Edit activity' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit activity' })
  await dialog.getByLabel('Description').fill('Final version of the note')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(timeline.getByRole('listitem').filter({ hasText: 'Final version of the note' })).toBeVisible()
  await expect(timeline.getByText('First draft of a note')).toHaveCount(0)

  await timeline
    .getByRole('listitem')
    .filter({ hasText: 'Final version of the note' })
    .getByRole('button', { name: 'Delete activity' })
    .click()
  const confirm = page.getByRole('alertdialog')
  await expect(confirm).toContainText('Delete this activity?')
  await confirm.getByRole('button', { name: 'Delete' }).click()
  await expect(confirm).toBeHidden()
  await expect(timeline.getByText('Final version of the note')).toHaveCount(0)
  await expect(stageEntry).toBeVisible()
})

test('a follow-up due in 3 days shows under Next 7 days, and one dated yesterday under Overdue', async ({
  page,
  api,
}) => {
  const contact = await api.post('/contacts', { name: unique('Fay Fowler') })
  const soon = unique('Send the proposal')
  const late = unique('Call back about pricing')
  await api.post('/activities', {
    type: 'call',
    contact_id: contact.id,
    description: late,
    occurred_at: `${todayIso(-3)}T10:00:00`,
    follow_up_date: todayIso(-1),
  })
  await page.goto(`/contacts/${contact.id}`)
  const timeline = page.getByRole('region', { name: 'Timeline' })
  await timeline.getByLabel('Description').fill(soon)
  await timeline.getByLabel('Follow-up date').fill(todayIso(3))
  await timeline.getByRole('button', { name: 'Log activity' }).click()
  await expect(timeline.getByRole('listitem').first()).toContainText(soon)

  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  await expect(
    page.getByRole('list', { name: 'Next 7 days' }).getByRole('listitem').filter({ hasText: soon }),
  ).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Overdue' }).getByRole('listitem').filter({ hasText: late }),
  ).toContainText('1 day late')
})

test('marking done from a timeline takes it off the dashboard, and unticking brings it back', async ({ page, api }) => {
  const contact = await api.post('/contacts', { name: unique('Theo Tick') })
  const text = unique('Book the onsite visit')
  await api.post('/activities', {
    type: 'note',
    contact_id: contact.id,
    description: text,
    occurred_at: `${todayIso(-1)}T10:00:00`,
    follow_up_date: todayIso(2),
  })
  const upcoming = page.getByRole('list', { name: 'Next 7 days' })
  const sidebar = page.getByRole('navigation')
  await page.goto('/')
  await expect(upcoming.getByText(text)).toBeVisible()

  await page.goto(`/contacts/${contact.id}`)
  const entry = page.getByRole('region', { name: 'Timeline' }).getByRole('listitem').filter({ hasText: text })
  await entry.getByRole('checkbox', { name: 'Mark done' }).click()
  await expect(entry.getByRole('checkbox')).toBeChecked()
  await sidebar.getByRole('link', { name: 'Dashboard' }).click()
  await expect(upcoming.getByRole('listitem').first()).toBeVisible()
  await expect(upcoming.getByText(text)).toHaveCount(0)

  await page.goBack()
  await entry.getByRole('checkbox', { name: 'Mark done' }).click()
  await expect(entry.getByRole('checkbox')).not.toBeChecked()
  await sidebar.getByRole('link', { name: 'Dashboard' }).click()
  await expect(upcoming.getByText(text)).toBeVisible()
})
