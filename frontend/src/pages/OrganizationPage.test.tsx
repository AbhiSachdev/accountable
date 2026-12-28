import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openApp } from '../test/render'
import { organizationPage } from '../test/samples'
import { failWith, replyWith, saves } from '../test/server'

const northwind = organizationPage(1)!
const harbor = organizationPage(2)!

const panel = async (name: string) => within(await screen.findByRole('region', { name }))
const item = (list: ReturnType<typeof within>, name: string) => list.getByRole('link', { name }).closest('li')!

async function openForm(button: string, title: string) {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  return within(screen.getByRole('dialog', { name: title }))
}

async function askToDeleteHarbor() {
  replyWith('get', '/organizations/2', { ...harbor, deals: [], counts: { contacts: 1, deals: 0 } })
  openApp('/organizations/2')
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  return within(screen.getByRole('alertdialog', { name: 'Delete organization' }))
}

it('shows its details, open pipeline and revenue won', async () => {
  openApp('/organizations/1')
  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Logistics' })).toBeInTheDocument()
  expect(document.title).toBe('Northwind Logistics | Accountable')

  const details = screen.getByRole('region', { name: 'Details' })
  expect(details).toHaveTextContent('IndustryLogistics')
  expect(details).toHaveTextContent('NotesRuns 80 trucks.')
  expect(details).toHaveTextContent('Open pipeline$86,000')
  expect(details).toHaveTextContent('Revenue won$50,000')
  const website = within(details).getByRole('link', { name: 'northwind.example' })
  expect(website).toHaveAttribute('href', 'https://northwind.example')
  expect(website).toHaveAttribute('target', '_blank')
})

it('lists its contacts with their job title and status, and opens one', async () => {
  openApp('/organizations/1')
  const contacts = await panel('Contacts')
  expect(contacts.getAllByRole('listitem')).toHaveLength(2)
  expect(contacts.queryByText('No contacts yet.')).not.toBeInTheDocument()
  expect(item(contacts, 'Dana Reyes')).toHaveTextContent('Operations DirectorCustomer')
  expect(item(contacts, 'Sam Whitaker')).toHaveTextContent('Fleet ManagerQualified')
  await userEvent.click(contacts.getByRole('link', { name: 'Dana Reyes' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Dana Reyes' })).toBeInTheDocument()
})

it('lists its deals with their stage, value and close date, marks the late one, and opens one', async () => {
  openApp('/organizations/1')
  const deals = await panel('Deals')
  expect(deals.getAllByRole('listitem').map((deal) => deal.textContent)).toEqual([
    'Fleet rolloutNew$64,000Jan 15, 2027',
    'Inventory syncQualified$22,000Nov 10, 2026Late',
    'Route plannerWon$50,000Oct 5, 2026',
  ])
  expect(deals.queryByText('No deals yet.')).not.toBeInTheDocument()
  await userEvent.click(deals.getByRole('link', { name: 'Inventory sync' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Inventory sync' })).toBeInTheDocument()
})

it('shows what happened on its contacts and deals, but logs nothing itself', async () => {
  openApp('/organizations/1')
  const timeline = await panel('Timeline')
  const call = (await timeline.findByText('Talked through pricing')).closest('li')!
  expect(within(call).getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute('href', '/contacts/1')
  const move = timeline.getByText('Moved from New to Qualified').closest('li')!
  expect(within(move).getByRole('link', { name: 'Inventory sync' })).toHaveAttribute('href', '/deals/2')
  expect(screen.queryByRole('button', { name: 'Log activity' })).not.toBeInTheDocument()
})

it('says when it has no contacts, deals or website', async () => {
  replyWith('get', '/organizations/2', { ...harbor, deals: [] })
  openApp('/organizations/2')
  expect((await panel('Contacts')).getByText('No contacts yet.')).toBeInTheDocument()
  expect((await panel('Deals')).getByText('No deals yet.')).toBeInTheDocument()
  const details = await panel('Details')
  expect(details.queryByRole('link')).not.toBeInTheDocument()
  expect(details.getAllByText('$0')).toHaveLength(2)
})

it('says when the organization doesn’t exist, with a link back to the table', async () => {
  openApp('/organizations/999')
  expect(await screen.findByText("This organization doesn't exist. It may have been deleted.")).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Back to organizations' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Organizations' })).toBeInTheDocument()
})

it('edits the organization, then shows the change', async () => {
  openApp('/organizations/1')
  const form = await openForm('Edit', 'Edit organization')
  await userEvent.clear(form.getByLabelText('Name'))
  await userEvent.type(form.getByLabelText('Name'), 'Northwind Freight')
  replyWith('get', '/organizations/1', { ...northwind, name: 'Northwind Freight' })
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Freight' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'PATCH',
      path: '/organizations/1',
      body: {
        name: 'Northwind Freight',
        website: 'northwind.example',
        industry: 'Logistics',
        notes: 'Runs 80 trucks.',
      },
    },
  ])
})

it('adds a contact with the organization filled in', async () => {
  openApp('/organizations/1')
  const form = await openForm('Add contact', 'Add contact')
  expect(await form.findByRole('option', { name: 'Northwind Logistics', selected: true })).toBeInTheDocument()
  await userEvent.type(form.getByLabelText('Name'), 'Olive Grant')
  const olive = { ...northwind.contacts[0], id: 4, name: 'Olive Grant' }
  replyWith('get', '/organizations/1', { ...northwind, contacts: [...northwind.contacts, olive] })
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await (await panel('Contacts')).findByRole('link', { name: 'Olive Grant' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'POST',
      path: '/contacts',
      body: { name: 'Olive Grant', email: '', phone: '', job_title: '', organization_id: 1, status: 'lead' },
    },
  ])
})

it('adds a deal with the organization filled in', async () => {
  openApp('/organizations/1')
  const form = await openForm('Add deal', 'Add deal')
  expect(await form.findByRole('option', { name: 'Northwind Logistics', selected: true })).toBeInTheDocument()
  await userEvent.type(form.getByLabelText('Name'), 'Depot tablets')
  await userEvent.type(form.getByLabelText('Value ($)'), '4000')
  await userEvent.selectOptions(form.getByLabelText('Main contact'), 'Sam Whitaker')
  const tablets = { ...northwind.deals[0], id: 6, name: 'Depot tablets' }
  replyWith('get', '/organizations/1', { ...northwind, deals: [...northwind.deals, tablets] })
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await (await panel('Deals')).findByRole('link', { name: 'Depot tablets' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'POST',
      path: '/deals',
      body: {
        name: 'Depot tablets',
        organization_id: 1,
        contact_id: 2,
        stage: 'new',
        value: 4000,
        probability: 10,
        close_date: '2026-12-23',
      },
    },
  ])
})

it.each([
  { what: 'organization', button: 'Edit', title: 'Edit organization', method: 'patch', path: '/organizations/1' },
  { what: 'contact', button: 'Add contact', title: 'Add contact', method: 'post', path: '/contacts' },
  { what: 'deal', button: 'Add deal', title: 'Add deal', method: 'post', path: '/deals' },
] as const)(
  'says when the $what isn’t saved, keeps what was typed, and can be cancelled',
  async ({ what, button, title, method, path }) => {
    failWith(method, path)
    openApp('/organizations/1')
    const form = await openForm(button, title)
    await userEvent.clear(form.getByLabelText('Name'))
    await userEvent.type(form.getByLabelText('Name'), 'Depot')
    if (what === 'deal') await userEvent.type(form.getByLabelText('Value ($)'), '4000')
    await userEvent.click(form.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText(`Couldn't save the ${what}. Try again.`)).toBeInTheDocument()
    expect(form.getByLabelText('Name')).toHaveValue('Depot')

    await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Northwind Logistics' })).toBeInTheDocument()
  },
)

it('deletes the organization after asking, then goes back to the table', async () => {
  const dialog = await askToDeleteHarbor()
  expect(
    dialog.getByText('Delete Harbor Health? Its 1 contact will be kept, with no organization.'),
  ).toBeInTheDocument()
  expect(saves).toEqual([])
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Organizations' })).toBeInTheDocument()
  expect(saves).toEqual([{ method: 'DELETE', path: '/organizations/2' }])
})

it('stays on the page when the delete fails, and says so', async () => {
  failWith('delete', '/organizations/2')
  const dialog = await askToDeleteHarbor()
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText("Couldn't delete the organization. Try again.")).toBeInTheDocument()
  await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(screen.getByRole('heading', { level: 1, name: 'Harbor Health' })).toBeInTheDocument()
})

it('refuses to delete it while it has deals', async () => {
  openApp('/organizations/1')
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  const dialog = within(screen.getByRole('alertdialog', { name: "This organization can't be deleted" }))
  expect(
    dialog.getByText("Northwind Logistics has 3 deals, so it can't be deleted. Delete or move its deals first."),
  ).toBeInTheDocument()
  expect(dialog.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  await userEvent.click(dialog.getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(saves).toEqual([])
})
