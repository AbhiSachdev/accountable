import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openApp } from '../test/render'
import { organizationPage, organizations } from '../test/samples'
import { failWith, replyWith, saves } from '../test/server'

const [northwind, harbor] = organizations

const row = (name: string) => screen.findByRole('row', { name: new RegExp(name) })

async function openForm(button: string, title: string) {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  return within(screen.getByRole('dialog', { name: title }))
}

async function askToDeleteHarbor(counts: { contacts: number; deals: number }) {
  replyWith('get', '/organizations/2', { ...organizationPage(2), deals: [], counts })
  openApp('/organizations')
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Harbor Health' }))
  return within(screen.getByRole('alertdialog', { name: 'Delete organization' }))
}

it('lists every organization with its figures', async () => {
  openApp('/organizations')
  const cells = within(await row('Northwind Logistics')).getAllByRole('cell')
  expect(cells.slice(0, 6).map((cell) => cell.textContent)).toEqual([
    'Northwind Logistics',
    'Logistics',
    'northwind.example',
    '2',
    '2',
    '$86,000',
  ])
  expect(await row('Harbor Health')).toHaveTextContent('$38,500')
  expect(screen.getByText('2 organizations')).toBeInTheDocument()
})

it('opens an organization from its row, and its website in a new tab', async () => {
  openApp('/organizations')
  const website = await screen.findByRole('link', { name: 'northwind.example' })
  expect(website).toHaveAttribute('href', 'https://northwind.example')
  expect(website).toHaveAttribute('target', '_blank')
  await userEvent.click(website)
  expect(screen.getByRole('heading', { level: 1, name: 'Organizations' })).toBeInTheDocument()

  await userEvent.click(screen.getByRole('cell', { name: 'Healthcare' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Harbor Health' })).toBeInTheDocument()
})

it('searches the text columns but not the figures', async () => {
  openApp('/organizations')
  const search = await screen.findByRole('searchbox', { name: 'Search organizations' })
  await userEvent.type(search, 'healthcare')
  expect(screen.getByRole('link', { name: 'Harbor Health' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Northwind Logistics' })).not.toBeInTheDocument()

  await userEvent.clear(search)
  await userEvent.type(search, '38500')
  expect(screen.getByText('Nothing matches “38500”.')).toBeInTheDocument()
})

it('says when there are none, with a button to add the first', async () => {
  replyWith('get', '/organizations', [])
  openApp('/organizations')
  const empty = (await screen.findByText('No organizations yet.')).parentElement!
  await userEvent.click(within(empty).getByRole('button', { name: 'Add organization' }))
  expect(screen.getByRole('dialog', { name: 'Add organization' })).toBeInTheDocument()
})

it('adds an organization, then shows it in the table', async () => {
  openApp('/organizations')
  const form = await openForm('Add organization', 'Add organization')
  await userEvent.type(form.getByLabelText('Name'), 'Orchard Labs')
  await userEvent.type(form.getByLabelText('Website'), 'orchard.example')
  await userEvent.type(form.getByLabelText('Industry'), 'Research')
  await userEvent.type(form.getByLabelText('Notes'), 'Met at the fair.')
  replyWith('get', '/organizations', [...organizations, { ...harbor, id: 3, name: 'Orchard Labs' }])
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('link', { name: 'Orchard Labs' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'POST',
      path: '/organizations',
      body: { name: 'Orchard Labs', website: 'orchard.example', industry: 'Research', notes: 'Met at the fair.' },
    },
  ])
})

it('edits an organization from its row, then shows the change', async () => {
  openApp('/organizations')
  const form = await openForm('Edit Northwind Logistics', 'Edit organization')
  expect(form.getByLabelText('Name')).toHaveValue('Northwind Logistics')
  await userEvent.clear(form.getByLabelText('Industry'))
  await userEvent.type(form.getByLabelText('Industry'), 'Freight')
  replyWith('get', '/organizations', [{ ...northwind, industry: 'Freight' }, harbor])
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('cell', { name: 'Freight' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'PATCH',
      path: '/organizations/1',
      body: {
        name: 'Northwind Logistics',
        website: 'northwind.example',
        industry: 'Freight',
        notes: 'Runs 80 trucks.',
      },
    },
  ])
})

it.each([
  { action: 'an add', button: 'Add organization', title: 'Add organization', method: 'post', path: '/organizations' },
  {
    action: 'an edit',
    button: 'Edit Harbor Health',
    title: 'Edit organization',
    method: 'patch',
    path: '/organizations/2',
  },
] as const)('says when $action isn’t saved, and keeps what was typed', async ({ button, title, method, path }) => {
  failWith(method, path)
  openApp('/organizations')
  const form = await openForm(button, title)
  await userEvent.clear(form.getByLabelText('Name'))
  await userEvent.type(form.getByLabelText('Name'), 'Orchard Labs')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText("Couldn't save the organization. Try again.")).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Orchard Labs')
})

it('forgets what was typed when the form is cancelled', async () => {
  openApp('/organizations')
  const form = await openForm('Add organization', 'Add organization')
  await userEvent.type(form.getByLabelText('Name'), 'Orchard Labs')
  await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([])

  const reopened = await openForm('Add organization', 'Add organization')
  expect(reopened.getByLabelText('Name')).toHaveValue('')
})

it('deletes an organization with no deals, after saying its contacts are kept', async () => {
  const dialog = await askToDeleteHarbor({ contacts: 4, deals: 0 })
  expect(
    await dialog.findByText('Delete Harbor Health? Its 4 contacts will be kept, with no organization.'),
  ).toBeInTheDocument()
  expect(saves).toEqual([])
  replyWith('get', '/organizations', [northwind])
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))

  await waitFor(() => expect(screen.queryByRole('link', { name: 'Harbor Health' })).not.toBeInTheDocument())
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(saves).toEqual([{ method: 'DELETE', path: '/organizations/2' }])
})

it('says when a delete fails, and can be cancelled', async () => {
  failWith('delete', '/organizations/2')
  const dialog = await askToDeleteHarbor({ contacts: 0, deals: 0 })
  await dialog.findByText('Delete Harbor Health?')
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText("Couldn't delete the organization. Try again.")).toBeInTheDocument()

  await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Harbor Health' })).toBeInTheDocument()
})

it('refuses to delete an organization that has deals', async () => {
  openApp('/organizations')
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Northwind Logistics' }))
  const dialog = within(await screen.findByRole('alertdialog', { name: "This organization can't be deleted" }))
  expect(
    dialog.getByText("Northwind Logistics has 3 deals, so it can't be deleted. Delete or move its deals first."),
  ).toBeInTheDocument()
  expect(dialog.getAllByRole('button').map((button) => button.textContent)).toEqual(['Close'])
  await userEvent.click(dialog.getByRole('button', { name: 'Close' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(saves).toEqual([])
})
