import { OPEN_STAGES, STAGES, isOpen, usualProbability } from './stages'
import type { DealRow, Stage } from './types'

type ColumnFigures = { count: number; value: number; expected: number | null; share: number | null }

function totals(deals: DealRow[]) {
  const value = deals.reduce((sum, d) => sum + d.value, 0)
  const expected = Math.round(deals.reduce((sum, d) => sum + d.value * d.probability, 0) / 100)
  return { count: deals.length, value, expected }
}

export function toColumns(deals: DealRow[]): Record<Stage, DealRow[]> {
  const sorted = [...deals].sort((a, b) => a.position - b.position || a.id - b.id)
  return Object.fromEntries(STAGES.map((s) => [s.key, sorted.filter((d) => d.stage === s.key)])) as Record<
    Stage,
    DealRow[]
  >
}

export function boardFigures(deals: DealRow[]) {
  const columns = toColumns(deals)
  const open = totals(OPEN_STAGES.flatMap((stage) => columns[stage]))
  const figures = Object.fromEntries(
    STAGES.map(({ key }) => {
      const { count, value, expected } = totals(columns[key])
      return [
        key,
        isOpen(key)
          ? { count, value, expected, share: open.value ? value / open.value : 0 }
          : { count, value, expected: null, share: null },
      ]
    }),
  ) as Record<Stage, ColumnFigures>
  return { open, columns: figures }
}

// The same change the backend makes, so the board can show it before the save returns.
export function moveCard(deals: DealRow[], id: number, stage: Stage, index: number, today: string): DealRow[] {
  const card = deals.find((d) => d.id === id)!
  const changed =
    card.stage === stage
      ? { ...card }
      : { ...card, stage, probability: usualProbability(stage), ...(isOpen(stage) ? {} : { close_date: today }) }
  const columns = toColumns(deals.filter((d) => d.id !== id))
  const target = columns[stage]
  target.splice(Math.min(index, target.length), 0, changed)
  const renumber = (column: DealRow[]) => column.map((d, position) => ({ ...d, position }))
  const placed = new Map([...renumber(columns[card.stage]), ...renumber(target)].map((d) => [d.id, d]))
  return deals.map((d) => placed.get(d.id) ?? d)
}
