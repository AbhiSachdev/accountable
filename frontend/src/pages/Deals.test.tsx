import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openApp } from '../test/render'
import { deals } from '../test/samples'
import { failWith, replyWith, saves } from '../test/server'

const row = (name: string) => screen.findByRole('row', { name: new RegExp(name) })

const cellTexts = (tableRow: HTMLElement) =>
  within(tableRow)
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

function columnTexts(header: string) {
  const [headings, ...rows] = screen.getAllByRole('row')
  const index = within(headings)
    .getAllByRole('columnheader')
    .findIndex((heading) => heading.textContent === header)
  return rows.map((tableRow) => cellTexts(tableRow)[index])
}

async function openForm(button: string) {
  await userEvent.click(await screen.findByRole('button', { name: button }))
  const form = within(screen.getByRole('dialog'))
  await form.findByRole('option', { name: 'Harbor Health' })
  return form
}

type Form = Awaited<ReturnType<typeof openForm>>

async function retype(form: Form, label: string, text: string) {
  await userEvent.clear(form.getByLabelText(label))
  await userEvent.type(form.getByLabelText(label), text)
}

async function openDelete(name: string) {
  await userEvent.click(await screen.findByRole('button', { name: `Delete ${name}` }))
  const dialog = screen.getByRole('alertdialog', { name: 'Delete deal' })
  await within(dialog).findByText(`Delete ${name}? This also deletes 3 activities.`)
  return within(dialog)
}

it('shows each deal with its figures, and marks only the late one', async () => {
  openApp('/deals')
  expect(cellTexts(await row('Inventory sync')).slice(0, 8)).toEqual([
    'Inventory sync',
    'Northwind Logistics',
    'Sam Whitaker',
    'Qualified',
    '$22,000',
    '25%',
    '$5,500',
    'Nov 10, 2026 Late',
  ])
  expect(screen.getByText('5 deals')).toBeInTheDocument()
  expect(columnTexts('Close date')).toEqual([
    'Jan 15, 2027',
    'Nov 10, 2026 Late',
    'Dec 18, 2026',
    'Oct 5, 2026',
    'Sep 14, 2026',
  ])
  expect(columnTexts('Main contact')).toEqual(['Dana Reyes', 'Sam Whitaker', '', 'Dana Reyes', ''])
})

it('opens a deal from its row, and what a link names from the link', async () => {
  openApp('/deals')
  await userEvent.click(within(await row('Fleet rollout')).getByText('$64,000'))
  expect(await screen.findByRole('heading', { level: 1, name: 'Fleet rollout' })).toBeInTheDocument()

  await userEvent.click(screen.getByRole('link', { name: 'Deals' }))
  await userEvent.click(within(await row('Fleet rollout')).getByRole('link', { name: 'Northwind Logistics' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Northwind Logistics' })).toBeInTheDocument()

  await userEvent.click(screen.getByRole('link', { name: 'Deals' }))
  await userEvent.click(within(await row('Fleet rollout')).getByRole('link', { name: 'Dana Reyes' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Dana Reyes' })).toBeInTheDocument()
})

it('searches names, organizations, contacts and stages, but not figures', async () => {
  openApp('/deals')
  const search = await screen.findByRole('searchbox', { name: 'Search deals' })
  const found = async (text: string) => {
    await userEvent.clear(search)
    await userEvent.type(search, text)
    return columnTexts('Name')
  }
  expect(await found('portal')).toEqual(['Portal setup'])
  expect(await found('harbor')).toEqual(['Portal setup', 'Old renewal'])
  expect(await found('dana')).toEqual(['Fleet rollout', 'Route planner'])
  expect(await found('qualified')).toEqual(['Inventory sync', 'Portal setup'])
  expect(await found('64')).toEqual([])
  expect(screen.getByText('Nothing matches “64”.')).toBeInTheDocument()
})

it.each([
  ['Value', ['$9,000', '$22,000', '$38,500', '$50,000', '$64,000']],
  ['Probability', ['0%', '10%', '25%', '40%', '100%']],
  ['Expected', ['$0', '$5,500', '$6,400', '$15,400', '$50,000']],
  ['Close date', ['Sep 14, 2026', 'Oct 5, 2026', 'Nov 10, 2026 Late', 'Dec 18, 2026', 'Jan 15, 2027']],
  ['Stage', ['New', 'Qualified', 'Qualified', 'Won', 'Lost']],
])('sorts by %s in its own order, both ways', async (header, ascending) => {
  openApp('/deals')
  const heading = await screen.findByRole('button', { name: header })
  await userEvent.click(heading)
  const firstClick = columnTexts(header)
  await userEvent.click(heading)
  const secondClick = columnTexts(header)
  expect([firstClick, secondClick]).toEqual(expect.arrayContaining([ascending, [...ascending].reverse()]))
})

it('offers to add the first deal when there are none', async () => {
  replyWith('get', '/deals', [])
  openApp('/deals')
  expect(await screen.findByText('No deals yet.')).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  const [, addFirst] = screen.getAllByRole('button', { name: 'Add deal' })
  await userEvent.click(addFirst)
  expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
})

it('adds a deal and shows it in the table', async () => {
  openApp('/deals')
  const form = await openForm('Add deal')
  await userEvent.type(form.getByLabelText('Name'), 'Dock scheduler')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'Harbor Health')
  await userEvent.selectOptions(form.getByLabelText('Main contact'), 'Grace Liu')
  await userEvent.selectOptions(form.getByLabelText('Stage'), 'Proposal')
  await userEvent.type(form.getByLabelText('Value ($)'), '12500')
  replyWith('get', '/deals', [...deals, { ...deals[2], id: 99, name: 'Dock scheduler' }])
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(await row('Dock scheduler')).toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'POST',
      path: '/deals',
      body: {
        name: 'Dock scheduler',
        organization_id: 2,
        contact_id: 3,
        stage: 'proposal',
        value: 12500,
        probability: 50,
        close_date: '2026-12-23',
      },
    },
  ])
})

it('edits a deal from its row, starting from what is saved', async () => {
  openApp('/deals')
  const form = await openForm('Edit Inventory sync')
  expect(screen.getByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Inventory sync')
  expect(form.getByLabelText('Organization')).toHaveDisplayValue('Northwind Logistics')
  expect(form.getByLabelText('Main contact')).toHaveDisplayValue('Sam Whitaker')
  expect(form.getByLabelText('Close date')).toHaveValue('2026-11-10')
  await userEvent.selectOptions(form.getByLabelText('Stage'), 'Won')
  replyWith('get', '/deals', [{ ...deals[1], stage: 'won', probability: 100, close_date: '2026-11-23' }])
  await userEvent.click(form.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(screen.getByText('Nov 23, 2026')).toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'PATCH',
      path: '/deals/2',
      body: {
        name: 'Inventory sync',
        organization_id: 1,
        contact_id: 2,
        stage: 'won',
        value: 22000,
        probability: 100,
        close_date: '2026-11-23',
      },
    },
  ])
})

it('saves nothing when the form is cancelled, and forgets what was typed', async () => {
  openApp('/deals')
  const form = await openForm('Edit Fleet rollout')
  await retype(form, 'Name', 'Something else')
  await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([])
  const reopened = await openForm('Edit Fleet rollout')
  expect(reopened.getByLabelText('Name')).toHaveValue('Fleet rollout')
})

it.each([
  ['Add deal', 'post', '/deals'],
  ['Edit Fleet rollout', 'patch', '/deals/1'],
] as const)('says so when "%s" can’t be saved, and keeps what was typed', async (button, method, path) => {
  failWith(method, path)
  openApp('/deals')
  const form = await openForm(button)
  await retype(form, 'Name', 'Dock scheduler')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'Harbor Health')
  await retype(form, 'Value ($)', '12500')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText("Couldn't save the deal. Try again.")).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Dock scheduler')
  expect(form.getByLabelText('Value ($)')).toHaveValue(12500)
})

it('asks before deleting a deal, then takes it out of the table', async () => {
  openApp('/deals')
  const firstAsk = await openDelete('Fleet rollout')
  await userEvent.click(firstAsk.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(saves).toEqual([])

  const secondAsk = await openDelete('Fleet rollout')
  replyWith('get', '/deals', deals.slice(1))
  await userEvent.click(secondAsk.getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  expect(screen.getByText('4 deals')).toBeInTheDocument()
  expect(columnTexts('Name')).not.toContain('Fleet rollout')
  expect(saves).toEqual([{ method: 'DELETE', path: '/deals/1' }])
})

it('says so when a deal can’t be deleted, and keeps it in the table', async () => {
  failWith('delete', '/deals/1')
  openApp('/deals')
  const dialog = await openDelete('Fleet rollout')
  await userEvent.click(dialog.getByRole('button', { name: 'Delete' }))
  expect(await screen.findByText("Couldn't delete the deal. Try again.")).toBeInTheDocument()
  await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
  expect(await row('Fleet rollout')).toBeInTheDocument()
})
