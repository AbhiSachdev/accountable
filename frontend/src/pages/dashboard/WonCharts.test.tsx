import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderInApp } from '../../test/render'
import { dashboard } from '../../test/samples'
import WonCharts from './WonCharts'

const rows = () =>
  within(screen.getByRole('table', { name: 'Revenue and deals won by month' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [
      within(row).getByRole('rowheader').textContent,
      ...within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ])

it('gives screen readers each month’s figures, oldest first, and totals the year', () => {
  const months = dashboard.months.map((m) => (m.month === '2026-03' ? { ...m, revenue: 85500, count: 2 } : m))
  renderInApp(<WonCharts months={months} />)
  expect(rows()).toHaveLength(12)
  expect(rows()[0]).toEqual(['December 2025', '$0', '0'])
  expect(rows()[3]).toEqual(['March 2026', '$85,500', '2'])
  expect(rows()[10]).toEqual(['October 2026', '$50,000', '1'])
  expect(screen.getByText('$135,500 in total')).toBeInTheDocument()
  expect(screen.getByText('3 in total')).toBeInTheDocument()
})

it('shows a year with nothing won as zeros', () => {
  renderInApp(<WonCharts months={dashboard.months.map((m) => ({ ...m, revenue: 0, count: 0 }))} />)
  expect(screen.getByText('$0 in total')).toBeInTheDocument()
  expect(screen.getByText('0 in total')).toBeInTheDocument()
  expect(rows().every(([, revenue, count]) => revenue === '$0' && count === '0')).toBe(true)
})
