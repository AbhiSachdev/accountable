import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openApp } from '../test/render'
import { deals } from '../test/samples'
import { failWith, replyWith, saves, server } from '../test/server'

const CARD = '[aria-roledescription="deal card"]'

const column = (stage: string) => within(screen.getByRole('region', { name: stage }))
const cards = (stage: string) => column(stage).queryAllByRole('button', { description: /To move a deal, press Space/ })
const card = (stage: string, name: string) => column(stage).getByRole('button', { name: new RegExp(`^${name}`) })

async function openBoard() {
  openApp('/pipeline')
  await screen.findByText('3 open deals')
  // dnd-kit adds the cards' instructions a moment after the cards themselves.
  await screen.findAllByRole('button', { description: /To move a deal, press Space/ })
}

async function openForm(stage: string) {
  await openBoard()
  await userEvent.click(column(stage).getByRole('button', { name: 'Add deal' }))
  return within(screen.getByRole('dialog', { name: 'Add deal' }))
}

describe('the board', () => {
  it('shows each stage’s deals, value and expected revenue, and the open pipeline’s', async () => {
    await openBoard()
    expect(screen.getByTestId('open-value')).toHaveTextContent('$124,500')
    expect(screen.getByTestId('open-expected')).toHaveTextContent('$27,300')
    expect(screen.getByText('51%')).toBeInTheDocument()
    expect(screen.getByText('49%')).toBeInTheDocument()

    expect(column('Qualified').getByText('2')).toBeInTheDocument()
    expect(column('Qualified').getByText('$60,500')).toBeInTheDocument()
    expect(column('Qualified').getByText('Expected $20,900')).toBeInTheDocument()
    expect(cards('Proposal')).toHaveLength(0)
    expect(column('Proposal').getByText('Expected $0')).toBeInTheDocument()
    for (const closed of ['Won', 'Lost']) {
      expect(column(closed).getByText('All time')).toBeInTheDocument()
      expect(column(closed).queryByText(/Expected/)).not.toBeInTheDocument()
    }
  })

  it('shows what matters on each card, and marks only open deals as late', async () => {
    await openBoard()
    const late = card('Qualified', 'Inventory sync')
    for (const text of ['$22,000', 'Northwind Logistics', '25%', 'Nov 10', 'Late', 'Sam Whitaker'])
      expect(within(late).getByText(text)).toBeInTheDocument()
    expect(within(card('New', 'Fleet rollout')).queryByText('Late')).not.toBeInTheDocument()

    const won = card('Won', 'Route planner')
    expect(within(won).getByText('Oct 5')).toBeInTheDocument()
    expect(within(won).getByText('$50K')).toBeInTheDocument()
    expect(within(won).queryByText('Late')).not.toBeInTheDocument()
  })

  it('keeps cards in the order they were left in', async () => {
    replyWith(
      'get',
      '/deals',
      deals.map((deal) => (deal.name === 'Inventory sync' ? { ...deal, position: 2 } : deal)),
    )
    await openBoard()
    const [first, second] = cards('Qualified')
    expect(first).toHaveTextContent('Portal setup')
    expect(second).toHaveTextContent('Inventory sync')
  })

  it('still shows every column when there are no deals', async () => {
    replyWith('get', '/deals', [])
    openApp('/pipeline')
    for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']) {
      expect(await screen.findByRole('region', { name: stage })).toHaveTextContent('$0')
      expect(cards(stage)).toHaveLength(0)
    }
    expect(screen.getByTestId('open-value')).toHaveTextContent('$0')
  })

  it('opens a deal by clicking its card, or with Enter', async () => {
    await openBoard()
    await userEvent.click(card('New', 'Fleet rollout'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Fleet rollout' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Pipeline' }))
    card('Lost', 'Old renewal').focus()
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { level: 1, name: 'Old renewal' })).toBeInTheDocument()
  })
})

describe('adding a deal', () => {
  it('starts at the column’s stage, and saves it there', async () => {
    const form = await openForm('Proposal')
    await userEvent.type(form.getByLabelText('Name'), 'Dock sensors')
    await userEvent.selectOptions(form.getByLabelText('Organization'), 'Harbor Health')
    await userEvent.type(form.getByLabelText('Value ($)'), '12000')
    await userEvent.click(form.getByRole('button', { name: 'Save' }))
    await expect.poll(() => screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(saves).toEqual([
      {
        method: 'POST',
        path: '/deals',
        body: {
          name: 'Dock sensors',
          organization_id: 2,
          contact_id: null,
          stage: 'proposal',
          value: 12000,
          probability: 50,
          close_date: '2026-12-23',
        },
      },
    ])
  })

  it('from Won, starts at 100% and closed today', async () => {
    const form = await openForm('Won')
    expect(form.getByLabelText('Stage')).toHaveDisplayValue('Won')
    expect(form.getByLabelText('Probability (%)')).toHaveValue(100)
    expect(form.getByLabelText('Close date')).toHaveValue('2026-11-23')
  })

  it('from the header, starts at New, and Cancel or Close saves nothing', async () => {
    await openBoard()
    for (const leave of ['Cancel', 'Close']) {
      await userEvent.click(screen.getAllByRole('button', { name: 'Add deal' })[0])
      const form = within(screen.getByRole('dialog', { name: 'Add deal' }))
      expect(form.getByLabelText('Stage')).toHaveDisplayValue('New')
      await userEvent.click(form.getByRole('button', { name: leave }))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    }
    expect(saves).toEqual([])
  })

  it('still opens the form when organizations and contacts can’t be loaded', async () => {
    failWith('get', '/organizations')
    failWith('get', '/contacts')
    const form = await openForm('New')
    expect(form.getByLabelText('Organization')).toHaveDisplayValue('Select an organization')
    expect(form.getByLabelText('Main contact')).toHaveDisplayValue('No main contact')
  })

  it('keeps the form open with what was typed when the save fails', async () => {
    failWith('post', '/deals')
    const form = await openForm('New')
    await userEvent.type(form.getByLabelText('Name'), 'Dock sensors')
    await userEvent.selectOptions(form.getByLabelText('Organization'), 'Harbor Health')
    await userEvent.type(form.getByLabelText('Value ($)'), '12000{Enter}')
    expect(await screen.findByText("Couldn't save the deal. Try again.")).toBeInTheDocument()
    expect(form.getByLabelText('Name')).toHaveValue('Dock sensors')
  })
})

// jsdom has no layout, so this lays out the board as the browser does: columns side by side and equally tall,
// cards stacked in them, and the picked-up card starting where it was.
function layOut(element: Element): DOMRect {
  const section = element.closest('section[aria-label]')
  if (!section) {
    const pickedUp = document.querySelector(`${CARD}[aria-pressed="true"]`)
    return pickedUp ? layOut(pickedUp) : new DOMRect()
  }
  const columns = [...section.parentElement!.children]
  const left = columns.indexOf(section) * 200
  const ownCard = element.closest(CARD)
  if (ownCard) return new DOMRect(left, 200 + [...ownCard.parentElement!.children].indexOf(ownCard) * 100, 180, 90)
  const tallest = Math.max(...columns.map((c) => c.querySelectorAll(CARD).length))
  return new DOMRect(left, 200, 180, tallest * 100)
}

describe('moving a card with the keyboard', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return layOut(this)
    })
  })
  afterEach(() => vi.restoreAllMocks())

  async function press(key: string, announced: string | RegExp) {
    await userEvent.keyboard(key)
    expect(await screen.findByText(announced)).toBeInTheDocument()
  }

  async function pickUp(stage: string, name: string) {
    await openBoard()
    card(stage, name).focus()
    await press(' ', new RegExp(`^(Picked up ${name}|${name} is in ${stage})\\.$`))
  }

  it('says how, and Escape puts the card back', async () => {
    await pickUp('New', 'Fleet rollout')
    expect(screen.getByText(/Use the arrow keys to move it, then Space to drop it/)).toBeInTheDocument()
    await press('{ArrowRight}', 'Fleet rollout is in Qualified.')
    await press('{Escape}', 'Stopped moving Fleet rollout. It is back where it was.')
    expect(cards('New')).toHaveLength(1)
    expect(cards('Qualified')).toHaveLength(2)
    expect(saves).toEqual([])
  })

  it('saves nothing when the card has nowhere to go and is dropped where it was', async () => {
    await pickUp('New', 'Fleet rollout')
    await userEvent.keyboard('{ArrowLeft}{ArrowUp}{ArrowDown}')
    await press(' ', 'Dropped Fleet rollout in New.')
    expect(saves).toEqual([])
  })

  it.each([
    { key: '{ArrowDown}', name: 'Inventory sync', past: 'Portal setup', path: '/deals/2/move', index: 1 },
    { key: '{ArrowUp}', name: 'Portal setup', past: 'Inventory sync', path: '/deals/3/move', index: 0 },
  ])('moves $name past $past in the same column with $key', async ({ key, name, past, path, index }) => {
    await pickUp('Qualified', name)
    await press(key, `${name} is over ${past} in Qualified.`)
    await press(' ', `Dropped ${name} in Qualified.`)
    await expect.poll(() => saves).toEqual([{ method: 'POST', path, body: { stage: 'qualified', index } }])
  })

  it('moves back a stage with the left arrow', async () => {
    await pickUp('Qualified', 'Portal setup')
    await press('{ArrowLeft}', 'Portal setup is in New.')
    await press(' ', 'Dropped Portal setup in New.')
    await expect.poll(() => saves).toMatchObject([{ path: '/deals/3/move', body: { stage: 'new' } }])
  })

  it('moves into an empty column', async () => {
    await pickUp('Qualified', 'Portal setup')
    await press('{ArrowRight}', 'Portal setup is in Proposal.')
    await press(' ', 'Dropped Portal setup in Proposal.')
    await expect
      .poll(() => saves)
      .toEqual([{ method: 'POST', path: '/deals/3/move', body: { stage: 'proposal', index: 0 } }])
  })

  it('changes every figure before the move is saved, and puts the card back if it isn’t', async () => {
    let finishSaving = () => {}
    const saving = new Promise<void>((resolve) => (finishSaving = resolve))
    server.use(
      http.post('/api/deals/1/move', async () => {
        await saving
        return HttpResponse.json({ detail: 'It failed' }, { status: 500 })
      }),
    )
    await pickUp('New', 'Fleet rollout')
    await press('{ArrowRight}', 'Fleet rollout is in Qualified.')
    await press(' ', 'Dropped Fleet rollout in Qualified.')

    expect(within(card('Qualified', 'Fleet rollout')).getByText('25%')).toBeInTheDocument()
    expect(column('New').getByTestId('column-total')).toHaveTextContent('$0')
    expect(column('Qualified').getByTestId('column-total')).toHaveTextContent('$124,500')
    expect(screen.getByTestId('open-expected')).toHaveTextContent('$36,900')

    // The deals can't be loaded again either, so the board itself has to put the card back.
    failWith('get', '/deals')
    finishSaving()
    expect(await screen.findByText("The move wasn't saved.")).toBeInTheDocument()
    expect(within(card('New', 'Fleet rollout')).getByText('10%')).toBeInTheDocument()
    expect(cards('Qualified')).toHaveLength(2)
    expect(screen.getByTestId('open-expected')).toHaveTextContent('$27,300')
  })
})
