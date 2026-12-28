import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openApp } from '../test/render'
import { contactPage, contacts } from '../test/samples'
import { failWith, replyWith, saves } from '../test/server'

const [dana, sam, grace] = contacts

const region = async (name: string) => within(await screen.findByRole('region', { name }))

async function openDialog(button: 'Edit' | 'Delete') {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  return within(await screen.findByRole(button === 'Edit' ? 'dialog' : 'alertdialog', { name: `${button} contact` }))
}

it('shows who the contact is, with links to their organization, email and phone', async () => {
  openApp('/contacts/1')
  expect(await screen.findByRole('heading', { level: 1, name: 'Dana Reyes' })).toBeInTheDocument()
  expect(screen.getByText('Operations Director at Northwind Logistics')).toBeInTheDocument()
  expect(document.title).toContain('Dana Reyes')

  const details = await region('Details')
  expect(details.getByText('Operations Director')).toBeInTheDocument()
  expect(details.getByText('Customer')).toBeInTheDocument()
  expect(details.getByRole('link', { name: 'Northwind Logistics' })).toHaveAttribute('href', '/organizations/1')
  expect(details.getByRole('link', { name: dana.email })).toHaveAttribute('href', `mailto:${dana.email}`)
  expect(details.getByRole('link', { name: dana.phone })).toHaveAttribute('href', `tel:${dana.phone}`)
  expect(await screen.findByRole('region', { name: 'Timeline' })).toBeInTheDocument()
})

it('lists the deals where they are the main contact', async () => {
  openApp('/contacts/1')
  const deals = (await region('Deals')).getAllByRole('listitem')
  expect(deals).toHaveLength(2)

  const [rollout, planner] = deals.map((deal) => within(deal))
  expect(rollout.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/1')
  expect(rollout.getByText('New')).toBeInTheDocument()
  expect(rollout.getByText('$64,000')).toBeInTheDocument()
  expect(rollout.getByText('Jan 15, 2027')).toBeInTheDocument()
  expect(planner.getByRole('link', { name: 'Route planner' })).toHaveAttribute('href', '/deals/4')
  expect(planner.getByText('Won')).toBeInTheDocument()
})

it('leaves out what isn’t known about a contact', async () => {
  openApp('/contacts/3')
  expect((await region('Details')).queryByRole('link')).not.toBeInTheDocument()
  const deals = await region('Deals')
  expect(deals.getByText('Not the main contact on any deal.')).toBeInTheDocument()
  expect(deals.queryByRole('listitem')).not.toBeInTheDocument()
})

it('edits the contact and shows the change', async () => {
  openApp('/contacts/1')
  const form = await openDialog('Edit')
  await form.findByRole('option', { name: 'Harbor Health' })
  expect(form.getByLabelText('Email')).toHaveValue(dana.email)
  await userEvent.clear(form.getByLabelText('Name'))
  await userEvent.type(form.getByLabelText('Name'), 'Dana Cole')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'Harbor Health')
  replyWith('get', '/contacts/1', { ...contactPage(1), name: 'Dana Cole' })
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Dana Cole' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'PATCH',
      path: '/contacts/1',
      body: {
        name: 'Dana Cole',
        email: dana.email,
        phone: dana.phone,
        job_title: dana.job_title,
        organization_id: 2,
        status: 'customer',
      },
    },
  ])
})

it('keeps the form open when the contact can’t be saved', async () => {
  failWith('patch', '/contacts/1')
  openApp('/contacts/1')
  const form = await openDialog('Edit')
  await userEvent.type(form.getByLabelText('Name'), ' Cole')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText("Couldn't save the contact. Try again.")).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Dana Reyes Cole')
})

it('shows what is really saved after a save fails', async () => {
  failWith('patch', '/contacts/1')
  openApp('/contacts/1')
  const form = await openDialog('Edit')
  replyWith('get', '/contacts/1', { ...contactPage(1), name: 'Dana Cole' })
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  await screen.findByText("Couldn't save the contact. Try again.")
  await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Dana Cole' })).toBeInTheDocument()
})

it('changes nothing when editing or deleting is cancelled', async () => {
  openApp('/contacts/1')
  const form = await openDialog('Edit')
  await userEvent.type(form.getByLabelText('Name'), ' Cole')
  await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  const confirm = await openDialog('Delete')
  await userEvent.click(confirm.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Dana Reyes' })).toBeInTheDocument()
  expect(saves).toEqual([])
})

it('deletes the contact after saying what goes with it, then goes back to the table', async () => {
  openApp('/contacts/1')
  const confirm = await openDialog('Delete')
  expect(
    confirm.getByText('Delete Dana Reyes? This also deletes 3 activities. 2 deals will be kept, with no main contact.'),
  ).toBeInTheDocument()
  replyWith('get', '/contacts', [sam, grace])
  await userEvent.click(confirm.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Contacts' })).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Sam Whitaker' })).toBeInTheDocument()
  expect(screen.queryByText('Dana Reyes')).not.toBeInTheDocument()
  expect(saves).toEqual([{ method: 'DELETE', path: '/contacts/1' }])
})

it('stays on the contact when it can’t be deleted', async () => {
  failWith('delete', '/contacts/1')
  openApp('/contacts/1')
  const confirm = await openDialog('Delete')
  await userEvent.click(confirm.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText("Couldn't delete the contact. Try again.")).toBeInTheDocument()
  await userEvent.click(confirm.getByRole('button', { name: 'Cancel' }))
  expect(screen.getByRole('heading', { level: 1, name: 'Dana Reyes' })).toBeInTheDocument()
})

it('says when the contact doesn’t exist, with a way back to the table', async () => {
  openApp('/contacts/404')
  expect(await screen.findByText("This contact doesn't exist. It may have been deleted.")).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Back to contacts' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Contacts' })).toBeInTheDocument()
})

it('doesn’t call a contact missing when it only failed to load', async () => {
  failWith('get', '/contacts/1')
  openApp('/contacts/1')
  expect(await screen.findByText(/^Couldn't load the data/)).toBeInTheDocument()
  expect(screen.queryByText(/doesn't exist/)).not.toBeInTheDocument()
})
