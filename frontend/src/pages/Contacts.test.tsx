import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { expect, it } from 'vitest'
import { openApp } from '../test/render'
import { contacts } from '../test/samples'
import { failWith, replyWith, saves, server } from '../test/server'

const [dana, sam, grace] = contacts

const row = (name: string) => screen.findByRole('row', { name: new RegExp(name) })

function names() {
  const [, body] = screen.getAllByRole('rowgroup')
  return within(body)
    .getAllByRole('row')
    .map((r) => within(r).getAllByRole('cell')[0].textContent)
}

async function openForm(button: string) {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  const dialog = await screen.findByRole('dialog')
  await within(dialog).findByRole('option', { name: 'Harbor Health' })
  return within(dialog)
}

async function askToDeleteDana() {
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Dana Reyes' }))
  const dialog = within(await screen.findByRole('alertdialog', { name: 'Delete contact' }))
  await dialog.findByText(
    'Delete Dana Reyes? This also deletes 3 activities. 2 deals will be kept, with no main contact.',
  )
  return dialog
}

it('lists each contact, with links to their organization, email and phone', async () => {
  openApp('/contacts')
  const danas = within(await row('Dana Reyes'))
  expect(screen.getByText('3 contacts')).toBeInTheDocument()
  expect(danas.getByText('Operations Director')).toBeInTheDocument()
  expect(danas.getByText('Customer')).toBeInTheDocument()
  expect(danas.getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute('href', '/contacts/1')
  expect(danas.getByRole('link', { name: 'Northwind Logistics' })).toHaveAttribute('href', '/organizations/1')
  expect(danas.getByRole('link', { name: dana.email })).toHaveAttribute('href', `mailto:${dana.email}`)
  expect(danas.getByRole('link', { name: dana.phone })).toHaveAttribute('href', `tel:${dana.phone}`)
  expect(within(await row('Grace Liu')).getAllByRole('link')).toHaveLength(1)
})

it('opens a contact when its row is clicked', async () => {
  openApp('/contacts')
  await userEvent.click(within(await row('Sam Whitaker')).getByText('Fleet Manager'))
  expect(await screen.findByRole('heading', { level: 1, name: 'Sam Whitaker' })).toBeInTheDocument()
})

it('opens the organization, not the contact, from the link in a row', async () => {
  openApp('/contacts')
  await userEvent.click(within(await row('Sam Whitaker')).getByRole('link', { name: 'Northwind Logistics' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Logistics' })).toBeInTheDocument()
})

it('stays on the table when an email link is clicked', async () => {
  openApp('/contacts')
  const email = within(await row('Dana Reyes')).getByRole('link', { name: dana.email })
  // jsdom can't open an email app.
  email.addEventListener('click', (event) => event.preventDefault())
  await userEvent.click(email)
  expect(screen.getByRole('heading', { level: 1, name: 'Contacts' })).toBeInTheDocument()
})

it('filters by status with chips that show how many there are', async () => {
  openApp('/contacts')
  const chips = within(await screen.findByRole('group', { name: 'Filter by status' }))
  const all = chips.getByRole('button', { name: 'All 3' })
  const qualified = chips.getByRole('button', { name: 'Qualified 1' })
  expect(all).toHaveAttribute('aria-pressed', 'true')

  await userEvent.click(qualified)
  expect(names()).toEqual(['Sam Whitaker'])
  expect(qualified).toHaveAttribute('aria-pressed', 'true')
  expect(all).toHaveAttribute('aria-pressed', 'false')

  await userEvent.click(all)
  expect(names()).toHaveLength(3)
})

it('says when no contact has the chosen status', async () => {
  replyWith('get', '/contacts', [dana, sam])
  openApp('/contacts')
  await userEvent.click(await screen.findByRole('button', { name: 'Lead 0' }))
  expect(screen.getByText('No lead contacts.')).toBeInTheDocument()
})

it('searches everything shown about a contact', async () => {
  openApp('/contacts')
  const search = await screen.findByRole('searchbox', { name: 'Search contacts' })
  await userEvent.type(search, 'northwind log')
  expect(names()).toEqual(['Dana Reyes', 'Sam Whitaker'])
  await userEvent.clear(search)
  await userEvent.type(search, '0102')
  expect(names()).toEqual(['Sam Whitaker'])
  await userEvent.clear(search)
  await userEvent.type(search, 'acme')
  expect(screen.getByText('Nothing matches “acme”.')).toBeInTheDocument()
})

it('sorts by status from lead to customer, not by the alphabet', async () => {
  openApp('/contacts')
  const heading = await screen.findByRole('button', { name: 'Status' })
  await userEvent.click(heading)
  expect(names()).toEqual(['Grace Liu', 'Sam Whitaker', 'Dana Reyes'])
  await userEvent.click(heading)
  expect(names()).toEqual(['Dana Reyes', 'Sam Whitaker', 'Grace Liu'])
})

it('offers to add the first contact when there are none', async () => {
  replyWith('get', '/contacts', [])
  openApp('/contacts')
  const empty = (await screen.findByText('No contacts yet.')).parentElement!
  await userEvent.click(within(empty).getByRole('button', { name: 'Add contact' }))
  expect(await screen.findByRole('dialog', { name: 'Add contact' })).toBeInTheDocument()
})

it('adds a contact and shows it in the table', async () => {
  openApp('/contacts')
  const form = await openForm('Add contact')
  await userEvent.type(form.getByLabelText('Name'), 'Ana Cruz')
  await userEvent.type(form.getByLabelText('Email'), 'ana@x.example')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'Harbor Health')
  await userEvent.selectOptions(form.getByLabelText('Status'), 'Qualified')
  const ana = {
    name: 'Ana Cruz',
    email: 'ana@x.example',
    phone: '',
    job_title: '',
    organization_id: 2,
    status: 'qualified',
  }
  replyWith('get', '/contacts', [...contacts, { ...ana, id: 4, organization_name: 'Harbor Health' }])
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await row('Ana Cruz')).toHaveTextContent('Harbor Health')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([{ method: 'POST', path: '/contacts', body: ana }])
})

it('adds a contact only once when Save is pressed twice', async () => {
  let finishSaving = () => {}
  const saving = new Promise<void>((resolve) => (finishSaving = resolve))
  let posts = 0
  server.use(
    http.post('/api/contacts', async () => {
      posts += 1
      await saving
      return HttpResponse.json({ id: 4 })
    }),
  )
  openApp('/contacts')
  const form = await openForm('Add contact')
  await userEvent.type(form.getByLabelText('Name'), 'Ana Cruz')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  await expect.poll(() => posts).toBe(1)
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  finishSaving()
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(posts).toBe(1)
})

it('edits a contact, starting from what is saved', async () => {
  openApp('/contacts')
  const form = await openForm('Edit Sam Whitaker')
  expect(form.getByRole('heading', { name: 'Edit contact' })).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Sam Whitaker')
  expect(form.getByLabelText('Organization')).toHaveDisplayValue('Northwind Logistics')
  await userEvent.clear(form.getByLabelText('Job title'))
  await userEvent.type(form.getByLabelText('Job title'), 'Buyer')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'No organization')
  replyWith('get', '/contacts', [dana, { ...sam, job_title: 'Buyer', organization_id: null, organization_name: null }])
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('cell', { name: 'Buyer' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'PATCH',
      path: '/contacts/2',
      body: {
        name: 'Sam Whitaker',
        email: sam.email,
        phone: sam.phone,
        job_title: 'Buyer',
        organization_id: null,
        status: 'qualified',
      },
    },
  ])
})

it.each([
  { change: 'an added', button: 'Add contact', method: 'post', path: '/contacts' },
  { change: 'an edited', button: 'Edit Grace Liu', method: 'patch', path: `/contacts/${grace.id}` },
] as const)('keeps the form open when $change contact can’t be saved', async ({ button, method, path }) => {
  failWith(method, path)
  openApp('/contacts')
  const form = await openForm(button)
  await userEvent.clear(form.getByLabelText('Name'))
  await userEvent.type(form.getByLabelText('Name'), 'Ana Cruz')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText("Couldn't save the contact. Try again.")).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Ana Cruz')
})

it('saves nothing when the form is cancelled', async () => {
  openApp('/contacts')
  const form = await openForm('Edit Dana Reyes')
  await userEvent.type(form.getByLabelText('Name'), ' Jr')
  await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(names()).toContain('Dana Reyes')
  expect(saves).toEqual([])
})

it('deletes a contact after saying what goes with it', async () => {
  openApp('/contacts')
  const dialog = await askToDeleteDana()
  replyWith('get', '/contacts', [sam, grace])
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  expect(names()).toEqual(['Sam Whitaker', 'Grace Liu'])
  expect(saves).toEqual([{ method: 'DELETE', path: '/contacts/1' }])
})

it('keeps a contact when the delete is cancelled', async () => {
  openApp('/contacts')
  const dialog = await askToDeleteDana()
  await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(names()).toContain('Dana Reyes')
  expect(saves).toEqual([])
})

it('says when a contact can’t be deleted', async () => {
  failWith('delete', '/contacts/1')
  openApp('/contacts')
  const dialog = await askToDeleteDana()
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText("Couldn't delete the contact. Try again.")).toBeInTheDocument()
  await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(names()).toContain('Dana Reyes')
})
