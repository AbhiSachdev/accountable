import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, Pencil, Search, Trash2 } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import EmptyState from './EmptyState'
import styles from './DataTable.module.css'

export type Column<T> = {
  id: string
  header: string
  value: (row: T) => string | number
  cell?: (row: T) => ReactNode
  sortValue?: (row: T) => string | number
  align?: 'right'
  search?: boolean
}

function compare(a: string | number, b: string | number): number {
  return typeof a === 'string' && typeof b === 'string' ? a.localeCompare(b) : Number(a) - Number(b)
}

type Props<T extends { id: number }> = {
  label: string
  rows: T[]
  columns: Column<T>[]
  rowName: (row: T) => string
  rowHref?: (row: T) => string
  onOpen: (row: T) => void
  onEdit: (row: T) => void
  onDelete: (row: T) => void
  onAdd: () => void
  emptyText: string
  addLabel: string
  filters?: ReactNode
}

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
})

function SortIcon({ direction }: { direction: false | 'asc' | 'desc' }) {
  if (direction === 'asc') return <ArrowUp size={14} aria-hidden="true" />
  if (direction === 'desc') return <ArrowDown size={14} aria-hidden="true" />
  return <ChevronsUpDown size={14} aria-hidden="true" className={styles.idle} />
}

export default function DataTable<T extends { id: number }>(props: Props<T>) {
  const { label, rows, columns, rowName, rowHref, onOpen, onEdit, onDelete, onAdd, emptyText, addLabel, filters } =
    props
  const [search, setSearch] = useState('')
  const [sorting, setSorting] = useState<SortingState>([])

  const byId = useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns])
  const columnDefs = useMemo(
    () =>
      columns.map((c) => {
        const key = c.sortValue ?? c.value
        return {
          id: c.id,
          header: c.header,
          accessorFn: (row: T) => c.value(row),
          sortFn: (a: { original: T }, b: { original: T }) => compare(key(a.original), key(b.original)),
        }
      }),
    [columns],
  )

  const table = useTable({
    features,
    columns: columnDefs,
    data: rows,
    state: { globalFilter: search, sorting },
    onGlobalFilterChange: setSearch,
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    globalFilterFn: 'includesString',
    getColumnCanGlobalFilter: (column) => byId.get(column.id)?.search !== false,
    getRowId: (row) => String(row.id),
  })

  if (rows.length === 0) {
    return (
      <section className={styles.panel}>
        {filters && <div className={styles.toolbar}>{filters}</div>}
        <EmptyState text={emptyText} addLabel={addLabel} onAdd={onAdd} />
      </section>
    )
  }

  const shown = table.getRowModel().rows

  return (
    <section className={styles.panel}>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            aria-label={`Search ${label.toLowerCase()}`}
            placeholder="Search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {filters}
      </div>
      <div className={styles.scroll}>
        <table className={styles.table} aria-label={label}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const column = byId.get(header.column.id)!
                  const direction = header.column.getIsSorted()
                  return (
                    <th
                      key={header.id}
                      className={column.align === 'right' ? styles.right : undefined}
                      aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : undefined}
                    >
                      <button type="button" className={styles.sort} onClick={header.column.getToggleSortingHandler()}>
                        {column.header}
                        <SortIcon direction={direction} />
                      </button>
                    </th>
                  )
                })}
                <th className={styles.actionsHead}>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            ))}
          </thead>
          <tbody>
            {shown.map((row) => {
              const item = row.original
              return (
                <tr key={row.id} className={styles.row} onClick={() => onOpen(item)}>
                  {columns.map((column, i) => (
                    <td key={column.id} className={column.align === 'right' ? `${styles.right} mono` : undefined}>
                      {i === 0 && rowHref ? (
                        <Link to={rowHref(item)} className={styles.name} onClick={(event) => event.stopPropagation()}>
                          {column.cell ? column.cell(item) : column.value(item)}
                        </Link>
                      ) : column.cell ? (
                        column.cell(item)
                      ) : (
                        column.value(item)
                      )}
                    </td>
                  ))}
                  <td className={styles.actions} onClick={(event) => event.stopPropagation()}>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Edit ${rowName(item)}`}
                      onClick={() => onEdit(item)}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Delete ${rowName(item)}`}
                      onClick={() => onDelete(item)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {shown.length === 0 && <p className={styles.noMatch}>Nothing matches “{search}”.</p>}
    </section>
  )
}
