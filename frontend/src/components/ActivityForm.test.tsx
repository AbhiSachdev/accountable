import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ActivityForm from './ActivityForm'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 23, 10, 30))
})
afterEach(() => vi.useRealTimers())

function setup() {
  const onSave = vi.fn()
  render(<ActivityForm submitLabel="Log activity" onSave={onSave} />)
  return onSave
}

describe('ActivityForm', () => {
  it('starts as a Note at now', () => {
    setup()
    expect(screen.getByRole('radio', { name: 'Note' })).toBeChecked()
    expect(screen.getByLabelText('When')).toHaveValue('2026-11-23T10:30')
    expect(screen.getByLabelText('Follow-up date')).toHaveValue('')
  })

  it('needs a description, and the follow-up is optional', async () => {
    const onSave = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(screen.getByText('Enter a description')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText('Description'), 'Sent the price sheet')
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(onSave).toHaveBeenCalledWith({
      type: 'note',
      description: 'Sent the price sheet',
      occurred_at: '2026-11-23T10:30:00',
      follow_up_date: null,
    })
  })

  it('sends what was entered', async () => {
    const onSave = setup()
    await userEvent.click(screen.getByRole('radio', { name: 'Call' }))
    await userEvent.type(screen.getByLabelText('Description'), 'Talked through the rollout')
    await userEvent.type(screen.getByLabelText('Follow-up date'), '2026-11-26')
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(onSave).toHaveBeenCalledWith({
      type: 'call',
      description: 'Talked through the rollout',
      occurred_at: '2026-11-23T10:30:00',
      follow_up_date: '2026-11-26',
    })
  })
})

describe('ActivityForm keeps the exact time', () => {
  it('sends the time picked in When', async () => {
    const onSave = setup()
    await userEvent.type(screen.getByLabelText('Description'), 'Called last week')
    await userEvent.clear(screen.getByLabelText('When'))
    await userEvent.type(screen.getByLabelText('When'), '2026-11-19T14:15')
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(onSave.mock.calls[0][0].occurred_at).toBe('2026-11-19T14:15')
  })

  it('sends now to the second when When is left alone', async () => {
    const onSave = vi.fn()
    vi.setSystemTime(new Date(2026, 10, 23, 10, 30, 15))
    render(<ActivityForm submitLabel="Log activity" onSave={onSave} />)
    await userEvent.type(screen.getByLabelText('Description'), 'Quick note')
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(onSave.mock.calls[0][0].occurred_at).toBe('2026-11-23T10:30:15')
  })

  it('sends the time of saving when When is left alone, however long the form was open', async () => {
    vi.setSystemTime(new Date(2026, 10, 23, 9, 0, 0))
    const onSave = vi.fn()
    render(<ActivityForm submitLabel="Log activity" onSave={onSave} />)
    vi.setSystemTime(new Date(2026, 10, 23, 9, 6, 20))
    await userEvent.type(screen.getByLabelText('Description'), 'Called them')
    await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(onSave.mock.calls[0][0].occurred_at).toBe('2026-11-23T09:06:20')
  })

  it('keeps an edited activity’s seconds when only the text changes', async () => {
    const onSave = vi.fn()
    const initial = {
      id: 1,
      type: 'call' as const,
      description: 'Old',
      occurred_at: '2026-11-20T09:15:42',
      follow_up_date: null,
      done: false,
      contact: null,
      deal: null,
    }
    render(<ActivityForm initial={initial} submitLabel="Save" onSave={onSave} />)
    expect(screen.getByLabelText('When')).toHaveValue('2026-11-20T09:15')
    await userEvent.clear(screen.getByLabelText('Description'))
    await userEvent.type(screen.getByLabelText('Description'), 'New')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({
      type: 'call',
      description: 'New',
      occurred_at: '2026-11-20T09:15:42',
      follow_up_date: null,
    })
  })
})
