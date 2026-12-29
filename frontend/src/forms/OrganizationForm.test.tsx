import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { renderInApp } from '../test/render'
import OrganizationForm, { industriesOf } from './OrganizationForm'

const harbor = { id: 2, name: 'Harbor Health', website: 'harbor.example', industry: 'Healthcare', notes: 'Two sites.' }

function setup(props: Partial<Parameters<typeof OrganizationForm>[0]> = {}) {
  const onSave = vi.fn()
  const onCancel = vi.fn()
  renderInApp(<OrganizationForm industries={[]} initial={{}} onSave={onSave} onCancel={onCancel} {...props} />)
  return { onSave, onCancel }
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }))

it('asks for a name before saving', async () => {
  const { onSave } = setup()
  await userEvent.type(screen.getByLabelText('Name'), '   ')
  await save()
  expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter a name')
  expect(screen.getByLabelText('Name')).toBeInvalid()
  expect(onSave).not.toHaveBeenCalled()
})

it('saves what was typed, without the spaces around it', async () => {
  const { onSave } = setup()
  await userEvent.type(screen.getByLabelText('Name'), ' Orchard Labs ')
  await userEvent.type(screen.getByLabelText('Website'), ' orchard.example ')
  await userEvent.type(screen.getByLabelText('Industry'), ' Research ')
  await userEvent.type(screen.getByLabelText('Notes'), ' Met at the fair. ')
  await save()
  expect(onSave).toHaveBeenCalledExactlyOnceWith({
    name: 'Orchard Labs',
    website: 'orchard.example',
    industry: 'Research',
    notes: 'Met at the fair.',
  })
})

it('starts from the organization being edited, and keeps what isn’t changed', async () => {
  const { onSave } = setup({ initial: harbor })
  await userEvent.clear(screen.getByLabelText('Website'))
  await save()
  expect(onSave).toHaveBeenCalledExactlyOnceWith({
    name: 'Harbor Health',
    website: '',
    industry: 'Healthcare',
    notes: 'Two sites.',
  })
})

it('suggests each industry already used once, in order', () => {
  const used = ['Retail', '', 'Healthcare', 'Retail'].map((industry) => ({ industry }))
  setup({ industries: industriesOf(used) })
  const suggestions = screen.getByLabelText<HTMLInputElement>('Industry').list!.options
  expect([...suggestions].map((option) => option.value)).toEqual(['Healthcare', 'Retail'])
})

it('can’t be saved twice while a save is under way', async () => {
  const { onSave } = setup({ initial: harbor, saving: true })
  await save()
  await userEvent.type(screen.getByLabelText('Name'), '{Enter}')
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  expect(onSave).not.toHaveBeenCalled()
})

it('cancels without saving', async () => {
  const { onSave, onCancel } = setup({ initial: harbor })
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onCancel).toHaveBeenCalledOnce()
  expect(onSave).not.toHaveBeenCalled()
})
