import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openApp } from '../test/render'
import { dealPage } from '../test/samples'
import { failWith, replyWith, saves } from '../test/server'

async function details() {
  const panel = within(await screen.findByRole('region', { name: 'Details' }))
  const values = panel.getAllByRole('definition').map((value) => value.textContent.trim())
  return Object.fromEntries(panel.getAllByRole('term').map((term, i) => [term.textContent, values[i]]))
}

async function openEdit() {
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  const form = within(screen.getByRole('dialog', { name: 'Edit deal' }))
  await form.findByRole('option', { name: 'Harbor Health' })
  await form.findByRole('option', { name: 'Dana Reyes' })
  return form
}

async function openDelete() {
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  return within(screen.getByRole('alertdialog', { name: 'Delete deal' }))
}

it('shows a late deal’s details, links and timeline', async () => {
  openApp('/deals/2')
  expect(await screen.findByRole('heading', { level: 1, name: 'Inventory sync' })).toBeInTheDocument()
  expect(document.title).toBe('Inventory sync | Accountable')
  expect(await details()).toEqual({
    Stage: 'Qualified',
    Value: '$22,000',
    Probability: '25%',
    Expected: '$5,500',
    'Close date': 'Nov 10, 2026 Late',
    Organization: 'Northwind Logistics',
    'Main contact': 'Sam Whitaker',
  })
  const panel = within(screen.getByRole('region', { name: 'Details' }))
  expect(panel.getByRole('link', { name: 'Northwind Logistics' })).toHaveAttribute('href', '/organizations/1')
  expect(panel.getByRole('link', { name: 'Sam Whitaker' })).toHaveAttribute('href', '/contacts/2')
  const timeline = within(screen.getByRole('region', { name: 'Timeline' }))
  expect(timeline.getByRole('button', { name: 'Log activity' })).toBeInTheDocument()
})

it('doesn’t call a closed deal late, and leaves out a missing main contact', async () => {
  openApp('/deals/5')
  expect(await details()).toMatchObject({ Stage: 'Lost', 'Close date': 'Sep 14, 2026', 'Main contact': '' })
})

it.each([
  ['a qualified deal', 2, 'Qualified', ['New', 'Qualified']],
  ['a won deal', 4, 'Won', ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won']],
  ['a lost deal', 5, 'Lost', ['Lost']],
])('marks the stage of %s, and colors the ones it passed', async (_deal, id, stage, colored) => {
  openApp(`/deals/${id}`)
  const steps = within(await screen.findByRole('list', { name: 'Stages' })).getAllByRole('listitem')
  const labels = (some: HTMLElement[]) => some.map((step) => step.textContent)
  expect(labels(steps)).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
  expect(labels(steps.filter((step) => step.ariaCurrent === 'step'))).toEqual([stage])
  expect(labels(steps.filter((step) => step.style.background))).toEqual(colored)
})

it('edits the deal and shows what was saved', async () => {
  openApp('/deals/2')
  const form = await openEdit()
  expect(form.getByLabelText('Main contact')).toHaveDisplayValue('Sam Whitaker')
  await userEvent.selectOptions(form.getByLabelText('Main contact'), 'No main contact')
  await userEvent.clear(form.getByLabelText('Value ($)'))
  await userEvent.type(form.getByLabelText('Value ($)'), '30000')
  replyWith('get', '/deals/2', { ...dealPage(2), value: 30000, contact_id: null, contact: null })
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(await details()).toMatchObject({ Value: '$30,000', Expected: '$7,500', 'Main contact': '' })
  expect(saves).toEqual([
    {
      method: 'PATCH',
      path: '/deals/2',
      body: {
        name: 'Inventory sync',
        organization_id: 1,
        contact_id: null,
        stage: 'qualified',
        value: 30000,
        probability: 25,
        close_date: '2026-11-10',
      },
    },
  ])
})

it('says so when the deal can’t be saved, and keeps what was typed until it is cancelled', async () => {
  failWith('patch', '/deals/2')
  openApp('/deals/2')
  const form = await openEdit()
  await userEvent.type(form.getByLabelText('Name'), ' again')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText("Couldn't save the deal. Try again.")).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Inventory sync again')

  await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Inventory sync' })).toBeInTheDocument()
})

it('asks before deleting the deal, then goes back to the table', async () => {
  openApp('/deals/2')
  const firstAsk = await openDelete()
  expect(firstAsk.getByText('Delete Inventory sync? This also deletes 3 activities.')).toBeInTheDocument()
  await userEvent.click(firstAsk.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(saves).toEqual([])

  const secondAsk = await openDelete()
  await userEvent.click(secondAsk.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Deals' })).toBeInTheDocument()
  expect(saves).toEqual([{ method: 'DELETE', path: '/deals/2' }])
})

it('says so when the deal can’t be deleted, and stays on its page', async () => {
  failWith('delete', '/deals/2')
  openApp('/deals/2')
  const dialog = await openDelete()
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText("Couldn't delete the deal. Try again.")).toBeInTheDocument()
  await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(screen.getByRole('heading', { level: 1, name: 'Inventory sync' })).toBeInTheDocument()
})

it('says when the deal doesn’t exist, with a way back', async () => {
  openApp('/deals/42')
  expect(await screen.findByText("This deal doesn't exist. It may have been deleted.")).toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Back to deals' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Deals' })).toBeInTheDocument()
})
