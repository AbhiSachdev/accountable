import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Activity } from '../../lib/types'
import { renderInApp } from '../../test/render'
import FollowUps from './FollowUps'

const base = { type: 'note' as const, occurred_at: '2026-11-01T09:00:00', done: false, contact: null, deal: null }
const overdue: Activity[] = [
  {
    ...base,
    id: 1,
    description: 'Check in after the demo',
    follow_up_date: '2026-11-16',
    contact: { id: 7, name: 'Marcus Bell' },
  },
  {
    ...base,
    id: 2,
    description: 'Chase the order form',
    follow_up_date: '2026-11-22',
    deal: { id: 4, name: 'Classroom licenses' },
    contact: { id: 9, name: 'Ben Carter' },
  },
]
const upcoming: Activity[] = [
  {
    ...base,
    id: 3,
    description: 'Prepare the demo',
    follow_up_date: '2026-11-23',
    deal: { id: 5, name: 'District-wide rollout' },
  },
  {
    ...base,
    id: 4,
    description: 'Email the case study',
    follow_up_date: '2026-11-24',
    contact: { id: 8, name: 'Priya Nair' },
  },
  {
    ...base,
    id: 5,
    description: 'Send the contract draft',
    follow_up_date: '2026-11-27',
    deal: { id: 6, name: 'Plant floor dashboards' },
  },
]

function setup(lists = { overdue, upcoming }) {
  const onTick = vi.fn()
  renderInApp(<FollowUps {...lists} today="2026-11-23" onTick={onTick} />)
  return onTick
}

const list = (name: string) => screen.getByRole('list', { name })
const item = (text: string) => screen.getByText(text).closest('li')!

describe('FollowUps', () => {
  it('says "Nothing due this week" when there are none', () => {
    setup({ overdue: [], upcoming: [] })
    expect(screen.getByText('Nothing due this week.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('puts overdue beside the next 7 days, with counts in the heading', () => {
    setup()
    expect(within(list('Overdue')).getAllByRole('listitem')).toHaveLength(2)
    expect(within(list('Next 7 days')).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('2 overdue, 3 due this week')).toBeInTheDocument()
  })

  it('shows how late, "Due today", "Tomorrow" or the date', () => {
    setup()
    expect(item('Check in after the demo')).toHaveTextContent('7 days late')
    expect(item('Chase the order form')).toHaveTextContent('1 day late')
    expect(item('Prepare the demo')).toHaveTextContent('Due today')
    expect(item('Email the case study')).toHaveTextContent('Tomorrow')
    expect(item('Send the contract draft')).toHaveTextContent('Nov 27')
  })

  it('links to the deal it is on, or else the contact', () => {
    setup()
    expect(within(item('Chase the order form')).getByRole('link')).toHaveAttribute('href', '/deals/4')
    expect(within(item('Check in after the demo')).getByRole('link')).toHaveAttribute('href', '/contacts/7')
  })

  it('tick calls back and shows the follow-up ticked while it fades out', async () => {
    const onTick = setup()
    const tick = within(item('Prepare the demo')).getByRole('checkbox', { name: 'Mark done' })
    await userEvent.click(tick)
    expect(onTick).toHaveBeenCalledWith(upcoming[0])
    expect(tick).toHaveAttribute('aria-checked', 'true')
  })

  it('keeps a ticked follow-up in its place until it has faded, even once the list drops it', async () => {
    const onTick = vi.fn()
    const { rerender } = renderInApp(
      <FollowUps overdue={overdue} upcoming={upcoming} today="2026-11-23" onTick={onTick} />,
    )
    await userEvent.click(within(item('Email the case study')).getByRole('checkbox'))
    rerender(<FollowUps overdue={overdue} upcoming={[upcoming[0], upcoming[2]]} today="2026-11-23" onTick={onTick} />)
    const texts = within(list('Next 7 days'))
      .getAllByRole('listitem')
      .map((li) => li.textContent)
    expect(texts[1]).toContain('Email the case study')
  })
})
