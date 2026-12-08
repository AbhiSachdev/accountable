import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import DealForm from './DealForm'

const organizations = [
  { id: 1, name: 'Acme' },
  { id: 2, name: 'Globex' },
]
const contacts = [
  { id: 10, name: 'Zed Acme', organization_id: 1 },
  { id: 11, name: 'Amy Globex', organization_id: 2 },
  { id: 12, name: 'Bea Nobody', organization_id: null },
]

function setup(initial = {}) {
  const onSave = vi.fn()
  render(
    <DealForm
      organizations={organizations}
      contacts={contacts}
      today="2026-11-23"
      initial={initial}
      onSave={onSave}
      onCancel={() => {}}
    />,
  )
  return onSave
}

describe('DealForm', () => {
  it('fills in a stage’s usual probability when the stage is picked', async () => {
    setup()
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'proposal')
    expect(screen.getByLabelText('Probability (%)')).toHaveValue(50)
  })

  it('fills in today for Won or Lost', async () => {
    setup()
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'won')
    expect(screen.getByLabelText('Probability (%)')).toHaveValue(100)
    expect(screen.getByLabelText('Close date')).toHaveValue('2026-11-23')
  })

  it('starts a new deal closing 30 days from today', () => {
    setup()
    expect(screen.getByLabelText('Close date')).toHaveValue('2026-12-23')
    expect(screen.getByLabelText('Stage')).toHaveValue('new')
    expect(screen.getByLabelText('Probability (%)')).toHaveValue(10)
  })

  it('asks for an organization before saving', async () => {
    const onSave = setup()
    await userEvent.type(screen.getByLabelText('Name'), 'Big deal')
    await userEvent.type(screen.getByLabelText('Value ($)'), '5000')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Choose an organization')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('lists the organization’s contacts first, then everyone else, then no main contact', async () => {
    setup()
    await userEvent.selectOptions(screen.getByLabelText('Organization'), '2')
    const options = within(screen.getByLabelText('Main contact')).getAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual(['Amy Globex', 'Bea Nobody', 'Zed Acme', 'No main contact'])
  })

  it('saves what was entered', async () => {
    const onSave = setup({ organization_id: 1, stage: 'qualified' })
    await userEvent.type(screen.getByLabelText('Name'), 'Big deal')
    await userEvent.type(screen.getByLabelText('Value ($)'), '5000')
    await userEvent.selectOptions(screen.getByLabelText('Main contact'), '10')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({
      name: 'Big deal',
      organization_id: 1,
      contact_id: 10,
      stage: 'qualified',
      value: 5000,
      probability: 25,
      close_date: '2026-12-23',
    })
  })
})
