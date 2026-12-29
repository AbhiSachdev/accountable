import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ContactForm from './ContactForm'

function setup() {
  const onSave = vi.fn()
  render(<ContactForm organizations={[{ id: 1, name: 'Acme' }]} initial={{}} onSave={onSave} onCancel={() => {}} />)
  return onSave
}

describe('ContactForm', () => {
  it('starts as a lead', () => {
    setup()
    expect(screen.getByLabelText('Status')).toHaveValue('lead')
  })

  it('needs a name', async () => {
    const onSave = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter a name')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows what is wrong with a bad email', async () => {
    const onSave = setup()
    await userEvent.type(screen.getByLabelText('Name'), 'Dana Reyes')
    await userEvent.type(screen.getByLabelText('Email'), 'dana-at-example')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Enter an email like name@example.com')).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('saves what was entered', async () => {
    const onSave = setup()
    await userEvent.type(screen.getByLabelText('Name'), 'Dana Reyes')
    await userEvent.selectOptions(screen.getByLabelText('Organization'), '1')
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'customer')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({
      name: 'Dana Reyes',
      email: '',
      phone: '',
      job_title: '',
      organization_id: 1,
      status: 'customer',
    })
  })
})
