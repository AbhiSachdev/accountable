import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { openApp } from '../test/render'
import { failWith } from '../test/server'
import { MessagesProvider, useMessage } from './Messages'

const NOT_LOADED = "Couldn't load the data. Check the app is running, then try again."

function FailingButtons() {
  const show = useMessage()
  return ['The deal failed', 'The contact failed'].map((text) => (
    <button key={text} type="button" onClick={() => show(text)}>
      {text.split(' ')[1]}
    </button>
  ))
}

// By keyboard, because messages use pointer capture, which jsdom doesn't have.
async function dismiss(message: string) {
  within(screen.getByText(message).closest('li')!).getByRole('button', { name: 'Dismiss' }).focus()
  await userEvent.keyboard('{Enter}')
}

function openButtons() {
  render(
    <MessagesProvider>
      <FailingButtons />
    </MessagesProvider>,
  )
}

it('dismisses one message and keeps the others', async () => {
  openButtons()
  await userEvent.click(screen.getByRole('button', { name: 'deal' }))
  await userEvent.click(screen.getByRole('button', { name: 'contact' }))
  await dismiss('The deal failed')
  expect(screen.queryByText('The deal failed')).not.toBeInTheDocument()
  expect(screen.getByText('The contact failed')).toBeInTheDocument()
})

it('takes a message away after a few seconds', () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  openButtons()
  fireEvent.click(screen.getByRole('button', { name: 'deal' }))
  act(() => vi.advanceTimersByTime(2000))
  expect(screen.getByText('The deal failed')).toBeInTheDocument()
  act(() => vi.advanceTimersByTime(8000))
  expect(screen.queryByText('The deal failed')).not.toBeInTheDocument()
})

it('says again that the data can’t be loaded when it fails later on', async () => {
  failWith('get', '/contacts')
  failWith('get', '/deals')
  openApp('/contacts')
  await screen.findByText(NOT_LOADED)
  await dismiss(NOT_LOADED)
  expect(screen.queryByText(NOT_LOADED)).not.toBeInTheDocument()

  vi.setSystemTime(Date.now() + 60_000)
  await userEvent.click(within(screen.getByRole('navigation')).getByRole('link', { name: 'Deals' }))
  expect(await screen.findByText(NOT_LOADED)).toBeInTheDocument()
})

it('shows a missing record’s own page instead of a message', async () => {
  openApp('/contacts/999')
  expect(await screen.findByText("This contact doesn't exist. It may have been deleted.")).toBeInTheDocument()
  expect(screen.queryByText(NOT_LOADED)).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('link', { name: 'Back to contacts' }))
  expect(await screen.findByRole('link', { name: 'Dana Reyes' })).toBeInTheDocument()
})
