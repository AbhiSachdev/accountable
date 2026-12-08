import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import DataTable, { type Column } from './DataTable'

type Row = { id: number; name: string; city: string; value: number }

const rows: Row[] = [
  { id: 1, name: 'Bravo', city: 'Austin', value: 300 },
  { id: 2, name: 'Alpha', city: 'Boston', value: 100 },
  { id: 3, name: 'Charlie', city: 'Austin', value: 200 },
]

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', value: (r) => r.name },
  { id: 'city', header: 'City', value: (r) => r.city },
  { id: 'value', header: 'Value', value: (r) => r.value, align: 'right' },
]

function names() {
  const body = screen.getAllByRole('rowgroup')[1]
  return within(body)
    .getAllByRole('row')
    .map((row) => within(row).getAllByRole('cell')[0].textContent)
}

function setup(data = rows) {
  const props = { onOpen: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onAdd: vi.fn() }
  render(
    <DataTable
      label="Things"
      rows={data}
      columns={columns}
      rowName={(r) => r.name}
      emptyText="No things yet."
      addLabel="Add thing"
      {...props}
    />,
  )
  return props
}

describe('DataTable', () => {
  it('filters rows on the shown text columns', async () => {
    setup()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search things' }), 'austin')
    expect(names()).toEqual(['Bravo', 'Charlie'])
    await userEvent.clear(screen.getByRole('searchbox'))
    await userEvent.type(screen.getByRole('searchbox'), 'ALPHA')
    expect(names()).toEqual(['Alpha'])
  })

  it('sorts by a heading, up then down', async () => {
    setup()
    await userEvent.click(screen.getByRole('button', { name: 'Name' }))
    expect(names()).toEqual(['Alpha', 'Bravo', 'Charlie'])
    await userEvent.click(screen.getByRole('button', { name: 'Name' }))
    expect(names()).toEqual(['Charlie', 'Bravo', 'Alpha'])
    expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'descending')
  })

  it('has edit and delete on each row, and opens a row when clicked', async () => {
    const props = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Edit Bravo' }))
    expect(props.onEdit).toHaveBeenCalledWith(rows[0])
    await userEvent.click(screen.getByRole('button', { name: 'Delete Charlie' }))
    expect(props.onDelete).toHaveBeenCalledWith(rows[2])
    expect(props.onOpen).not.toHaveBeenCalled()
    await userEvent.click(screen.getByText('Boston'))
    expect(props.onOpen).toHaveBeenCalledWith(rows[1])
  })

  it('says when it is empty, with a button to add the first one', async () => {
    const props = setup([])
    expect(screen.getByText('No things yet.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add thing' }))
    expect(props.onAdd).toHaveBeenCalled()
  })
})
