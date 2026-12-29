import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import DarkModeSwitch from './DarkModeSwitch'

const page = document.documentElement
const darkMode = () => screen.getByRole('switch', { name: 'Dark mode' })

it('starts off, with the page in light mode', () => {
  render(<DarkModeSwitch />)
  expect(darkMode()).not.toBeChecked()
  expect(page).not.toHaveAttribute('data-theme')
})

it('makes the page dark and saves the choice, then does the reverse', async () => {
  render(<DarkModeSwitch />)
  await userEvent.click(darkMode())
  expect(darkMode()).toBeChecked()
  expect(page).toHaveAttribute('data-theme', 'dark')
  expect(localStorage.getItem('theme')).toBe('dark')

  await userEvent.click(darkMode())
  expect(darkMode()).not.toBeChecked()
  expect(page).not.toHaveAttribute('data-theme')
  expect(localStorage.getItem('theme')).toBe('light')
})

it('starts on when the page opened in dark mode', () => {
  page.dataset.theme = 'dark'
  render(<DarkModeSwitch />)
  expect(darkMode()).toBeChecked()
})
