import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import ConfirmDelete from './ConfirmDelete'
import FormDialog from './FormDialog'

function AddDeal() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Add deal
      </button>
      <FormDialog title="New deal" open={open} onClose={() => setOpen(false)}>
        <label>
          Stage
          <select />
        </label>
        <label>
          Name
          <input />
        </label>
      </FormDialog>
    </>
  )
}

describe('FormDialog', () => {
  it('opens on its first field', async () => {
    render(<AddDeal />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
    expect(screen.getByRole('dialog', { name: 'New deal' })).toBeInTheDocument()
    expect(screen.getByLabelText('Stage')).toHaveFocus()
  })

  it.each([
    ['its Close button', () => userEvent.click(screen.getByRole('button', { name: 'Close' }))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
  ])('closes with %s', async (_way, close) => {
    render(<AddDeal />)
    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
    await close()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

function askToDelete(props: Partial<Parameters<typeof ConfirmDelete>[0]>) {
  const onConfirm = vi.fn()
  const onClose = vi.fn()
  render(<ConfirmDelete what="organization" message={undefined} onConfirm={onConfirm} onClose={onClose} {...props} />)
  return { onConfirm, onClose }
}

const allowed = { allowed: true, text: 'Delete Harbor Health?' }

describe('ConfirmDelete', () => {
  it('can’t delete until it knows what goes with the record', async () => {
    const { onConfirm } = askToDelete({ message: undefined })
    expect(screen.getByRole('alertdialog', { name: 'Delete organization' })).toHaveAccessibleDescription(
      'Checking what goes with it…',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('deletes only when Delete is pressed', async () => {
    const { onConfirm, onClose } = askToDelete({ message: allowed })
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription('Delete Harbor Health?')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('can’t delete twice while the first is being saved', async () => {
    const { onConfirm } = askToDelete({ message: allowed, busy: true })
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('only offers Close when the delete isn’t allowed', async () => {
    const { onClose } = askToDelete({ message: { allowed: false, text: 'Harbor Health has 1 deal.' } })
    expect(screen.getByRole('alertdialog', { name: "This organization can't be deleted" })).toHaveAccessibleDescription(
      'Harbor Health has 1 deal.',
    )
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Close'])
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
