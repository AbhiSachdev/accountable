import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { openApp } from '../test/render'
import { dashboard, TODAY } from '../test/samples'
import { failWith, replyWith, saves } from '../test/server'

const list = (name: string) => screen.findByRole('list', { name })

// jsdom doesn't run animations, and React listens there for the older name of the event.
const fadeOut = (element: Element) => fireEvent(element, new Event('webkitAnimationEnd', { bubbles: true }))

async function openForm(name: 'Add contact' | 'Add deal') {
  openApp('/')
  await userEvent.click(await screen.findByRole('button', { name }))
  return within(screen.getByRole('dialog', { name }))
}

it.each([
  ['11:59', 'Good morning.'],
  ['12:00', 'Good afternoon.'],
  ['18:00', 'Good evening.'],
])('at %s says "%s" with the date', async (time, greeting) => {
  vi.setSystemTime(new Date(`${TODAY}T${time}:00`))
  openApp('/')
  expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(`${greeting} Monday, November 23`)
})

it('shows the funnel from New down to Won, with each stage’s deals and value', async () => {
  openApp('/')
  const steps = within(await list('Pipeline funnel')).getAllByRole('listitem')
  expect(steps.map((step) => step.textContent)).toEqual([
    'New 3$125K',
    'Qualified 2$60.5K',
    'Proposal 0$0',
    'Negotiation 0$0',
    'Won 1$50K',
  ])
})

it('lists recent activity with how long ago it was, linked to what it’s on', async () => {
  openApp('/')
  const [call, move] = within(await list('Recent activity')).getAllByRole('listitem')
  expect(call).toHaveTextContent('1 day ago')
  expect(call).toHaveTextContent('Talked through pricing')
  expect(within(call).getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute('href', '/contacts/1')
  expect(move).toHaveTextContent('3 days ago')
  await userEvent.click(within(move).getByRole('link', { name: 'Inventory sync' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Inventory sync' })).toBeInTheDocument()
})

it('says so when nothing is due, logged or closed', async () => {
  replyWith('get', '/dashboard', {
    ...dashboard,
    follow_ups: { overdue: [], upcoming: [] },
    recent: [],
    win_rate: { won: 0, lost: 0, rate: null },
  })
  openApp('/')
  expect(await screen.findByText('Nothing due this week.')).toBeInTheDocument()
  expect(screen.getByText('Nothing logged yet.')).toBeInTheDocument()
  expect(screen.getByText('No deals closed yet')).toBeInTheDocument()
})

it('saves a ticked follow-up as done', async () => {
  openApp('/')
  await userEvent.click(within(await list('Overdue')).getByRole('checkbox', { name: 'Mark done' }))
  await expect.poll(() => saves).toEqual([{ method: 'PATCH', path: '/activities/11', body: { done: true } }])
})

it('says when a tick isn’t saved, and brings the follow-up back unticked', async () => {
  failWith('patch', '/activities/11')
  openApp('/')
  const followUp = within(await list('Overdue')).getByRole('listitem')
  await userEvent.click(within(followUp).getByRole('checkbox'))
  expect(within(followUp).getByRole('checkbox')).toBeChecked()
  expect(await screen.findByText("Couldn't save the activity. Try again.")).toBeInTheDocument()
  fadeOut(followUp)
  expect(within(await list('Overdue')).getByRole('checkbox')).not.toBeChecked()
})

it('adds a contact', async () => {
  const form = await openForm('Add contact')
  await userEvent.type(form.getByLabelText('Name'), 'Ola Berg')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'Harbor Health')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  await expect.poll(() => screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'POST',
      path: '/contacts',
      body: { name: 'Ola Berg', email: '', phone: '', job_title: '', organization_id: 2, status: 'lead' },
    },
  ])
})

it('adds a deal, starting at New with a close date in 30 days', async () => {
  const form = await openForm('Add deal')
  await userEvent.type(form.getByLabelText('Name'), 'Dock sensors')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'Northwind Logistics')
  await userEvent.selectOptions(form.getByLabelText('Main contact'), 'Dana Reyes')
  await userEvent.type(form.getByLabelText('Value ($)'), '12000')
  await userEvent.click(form.getByRole('button', { name: 'Save' }))
  await expect.poll(() => screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([
    {
      method: 'POST',
      path: '/deals',
      body: {
        name: 'Dock sensors',
        organization_id: 1,
        contact_id: 1,
        stage: 'new',
        value: 12000,
        probability: 10,
        close_date: '2026-12-23',
      },
    },
  ])
})

it('keeps the contact form open with what was typed when the save fails', async () => {
  failWith('post', '/contacts')
  const form = await openForm('Add contact')
  await userEvent.type(form.getByLabelText('Name'), 'Ola Berg{Enter}')
  expect(await screen.findByText("Couldn't save the contact. Try again.")).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Ola Berg')
})

it('keeps the deal form open with what was typed when the save fails', async () => {
  failWith('post', '/deals')
  const form = await openForm('Add deal')
  await userEvent.type(form.getByLabelText('Name'), 'Dock sensors')
  await userEvent.selectOptions(form.getByLabelText('Organization'), 'Northwind Logistics')
  await userEvent.type(form.getByLabelText('Value ($)'), '12000{Enter}')
  expect(await screen.findByText("Couldn't save the deal. Try again.")).toBeInTheDocument()
  expect(form.getByLabelText('Name')).toHaveValue('Dock sensors')
})

it.each(['Add contact', 'Add deal'] as const)('still opens "%s" when the lists can’t be loaded', async (name) => {
  failWith('get', '/organizations')
  failWith('get', '/contacts')
  const form = await openForm(name)
  expect(within(form.getByLabelText('Organization')).getAllByRole('option')).toHaveLength(1)
})

it.each(['Add contact', 'Add deal'] as const)('cancels "%s" without saving', async (name) => {
  const form = await openForm(name)
  await userEvent.type(form.getByLabelText('Name'), 'Changed my mind')
  await userEvent.click(form.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(saves).toEqual([])
})
