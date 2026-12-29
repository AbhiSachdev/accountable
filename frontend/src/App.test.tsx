import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openApp } from './test/render'
import { failWith, saves } from './test/server'

it('opens each section from the sidebar, with its tab title', async () => {
  openApp('/')
  expect(await screen.findByRole('heading', { level: 1, name: /^Good morning/ })).toBeInTheDocument()
  for (const name of ['Organizations', 'Contacts', 'Deals', 'Pipeline']) {
    await userEvent.click(within(screen.getByRole('navigation')).getByRole('link', { name }))
    expect(await screen.findByRole('heading', { level: 1, name })).toBeInTheDocument()
    expect(document.title).toContain(name)
  }
})

it('says once that the data can’t be loaded', async () => {
  failWith('get', '/organizations')
  failWith('get', '/contacts')
  openApp('/contacts')
  expect(await screen.findAllByText(/Couldn't load the data/)).toHaveLength(1)
})

it('opens a form on its first field, and saves what is typed', async () => {
  openApp('/organizations')
  await userEvent.click(await screen.findByRole('button', { name: 'Add organization' }))
  expect(screen.getByLabelText('Name')).toHaveFocus()
  await userEvent.keyboard('Orchard Labs{Enter}')
  await expect
    .poll(() => saves)
    .toEqual([
      { method: 'POST', path: '/organizations', body: { name: 'Orchard Labs', website: '', industry: '', notes: '' } },
    ])
})
