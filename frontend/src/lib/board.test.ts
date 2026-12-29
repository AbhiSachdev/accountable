import { describe, expect, it } from 'vitest'
import { boardFigures, moveCard, toColumns } from './board'
import type { DealRow, Stage } from './types'

let nextId = 1
function deal(
  stage: Stage,
  value: number,
  probability: number,
  position: number,
  extra: Partial<DealRow> = {},
): DealRow {
  return {
    id: nextId++,
    name: `Deal ${nextId}`,
    organization_id: 1,
    organization_name: 'Acme',
    contact_id: null,
    contact_name: null,
    stage,
    value,
    probability,
    close_date: '2026-12-31',
    position,
    ...extra,
  }
}

const ids = (deals: DealRow[], stage: Stage) => toColumns(deals)[stage].map((d) => d.id)

describe('boardFigures', () => {
  const deals = [
    deal('new', 10000, 10, 0),
    deal('new', 5000, 15, 1),
    deal('proposal', 20000, 50, 0),
    deal('won', 40000, 100, 0),
    deal('lost', 7000, 0, 0),
  ]
  const figures = boardFigures(deals)

  it('totals the open deals, with expected revenue rounded once', () => {
    expect(figures.open).toEqual({ count: 3, value: 35000, expected: 1000 + 750 + 10000 })
  })

  it('gives each open column its count, value, expected revenue and share of the open value', () => {
    expect(figures.columns.new).toEqual({ count: 2, value: 15000, expected: 1750, share: 15000 / 35000 })
    expect(figures.columns.qualified).toEqual({ count: 0, value: 0, expected: 0, share: 0 })
    expect(figures.columns.proposal).toEqual({ count: 1, value: 20000, expected: 10000, share: 20000 / 35000 })
  })

  it('gives Won and Lost no expected revenue or share', () => {
    expect(figures.columns.won).toEqual({ count: 1, value: 40000, expected: null, share: null })
    expect(figures.columns.lost).toEqual({ count: 1, value: 7000, expected: null, share: null })
  })
})

describe('moveCard', () => {
  const today = '2026-11-23'
  const a = deal('new', 1000, 15, 0)
  const b = deal('new', 1000, 10, 1)
  const c = deal('new', 1000, 10, 2)
  const p = deal('proposal', 1000, 50, 0)
  const q = deal('proposal', 1000, 50, 1)
  const deals = [c, p, a, q, b]

  it('puts columns in position order', () => {
    expect(ids(deals, 'new')).toEqual([a.id, b.id, c.id])
  })

  it('moves a card within its column and keeps its probability', () => {
    const moved = moveCard(deals, a.id, 'new', 2, today)
    expect(ids(moved, 'new')).toEqual([b.id, c.id, a.id])
    expect(toColumns(moved).new.map((d) => d.position)).toEqual([0, 1, 2])
    expect(moved.find((d) => d.id === a.id)!.probability).toBe(15)
  })

  it('moves a card into the middle of another column with that stage’s usual probability', () => {
    const moved = moveCard(deals, b.id, 'proposal', 1, today)
    expect(ids(moved, 'proposal')).toEqual([p.id, b.id, q.id])
    expect(ids(moved, 'new')).toEqual([a.id, c.id])
    expect(toColumns(moved).new.map((d) => d.position)).toEqual([0, 1])
    expect(moved.find((d) => d.id === b.id)).toMatchObject({ stage: 'proposal', probability: 50, position: 1 })
  })

  it('sets the close date to today when moved to Won or Lost', () => {
    const moved = moveCard(deals, c.id, 'won', 0, today)
    expect(moved.find((d) => d.id === c.id)).toMatchObject({ stage: 'won', probability: 100, close_date: today })
  })

  it('does not change the deals it was given', () => {
    moveCard(deals, b.id, 'proposal', 1, today)
    expect(b).toMatchObject({ stage: 'new', position: 1 })
  })
})
