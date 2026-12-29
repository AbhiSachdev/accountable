import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Activity } from '../lib/types'
import { renderInApp } from '../test/render'
import Timeline from './Timeline'

const base = { follow_up_date: null, done: false, contact: null, deal: null }
const entries: Activity[] = [
  {
    ...base,
    id: 3,
    type: 'call',
    description: 'Newest call',
    occurred_at: '2026-11-22T09:00:00',
    contact: { id: 7, name: 'Dana Reyes' },
  },
  {
    ...base,
    id: 2,
    type: 'stage',
    description: 'Moved from New to Qualified',
    occurred_at: '2026-11-20T09:00:00',
    deal: { id: 4, name: 'Fleet rollout' },
  },
  {
    ...base,
    id: 1,
    type: 'note',
    description: 'Oldest note',
    occurred_at: '2026-11-01T09:00:00',
    deal: { id: 4, name: 'Fleet rollout' },
    follow_up_date: '2026-11-25',
  },
]

function setup(showOn?: 'deals' | 'all') {
  const props = { onToggle: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() }
  renderInApp(<Timeline entries={entries} today="2026-11-23" showOn={showOn} {...props} />)
  return props
}

function entry(text: string) {
  return screen.getAllByRole('listitem').find((item) => item.textContent?.includes(text))!
}

describe('Timeline', () => {
  it('shows entries in the order given', () => {
    setup()
    const texts = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(texts[0]).toContain('Newest call')
    expect(texts[1]).toContain('Moved from New to Qualified')
    expect(texts[2]).toContain('Oldest note')
  })

  it('has no edit or delete on stage entries', async () => {
    const props = setup()
    expect(within(entry('Moved from New')).queryByRole('button', { name: 'Edit activity' })).toBeNull()
    expect(within(entry('Moved from New')).queryByRole('button', { name: 'Delete activity' })).toBeNull()
    await userEvent.click(within(entry('Newest call')).getByRole('button', { name: 'Edit activity' }))
    expect(props.onEdit).toHaveBeenCalledWith(entries[0])
    await userEvent.click(within(entry('Oldest note')).getByRole('button', { name: 'Delete activity' }))
    expect(props.onDelete).toHaveBeenCalledWith(entries[2])
  })

  it('shows a follow-up with its tick box, and the tick calls back', async () => {
    const props = setup()
    expect(entry('Oldest note')).toHaveTextContent('Follow up Nov 25, 2026')
    expect(within(entry('Newest call')).queryByRole('checkbox')).toBeNull()
    await userEvent.click(within(entry('Oldest note')).getByRole('checkbox', { name: 'Mark done' }))
    expect(props.onToggle).toHaveBeenCalledWith(entries[2])
  })

  it('shows what each entry is on only when asked', () => {
    setup()
    expect(screen.queryByRole('link', { name: 'Dana Reyes' })).toBeNull()
  })

  it('names the deal on a contact’s timeline', () => {
    setup('deals')
    expect(within(entry('Oldest note')).getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute(
      'href',
      '/deals/4',
    )
    expect(screen.queryByRole('link', { name: 'Dana Reyes' })).toBeNull()
  })

  it('names the contact or deal on an organization’s timeline', () => {
    setup('all')
    expect(within(entry('Newest call')).getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute(
      'href',
      '/contacts/7',
    )
    expect(within(entry('Oldest note')).getByRole('link', { name: 'Fleet rollout' })).toBeInTheDocument()
  })
})
