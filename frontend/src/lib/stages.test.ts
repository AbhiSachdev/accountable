import { describe, expect, it } from 'vitest'
import { STAGES, expected, isLate, stageOf, usualProbability } from './stages'

const today = '2026-11-23'

describe('isLate', () => {
  it('is true for an open deal closing before today', () => {
    expect(isLate({ stage: 'proposal', close_date: '2026-11-22' }, today)).toBe(true)
  })

  it('is false for a deal closing today or later', () => {
    expect(isLate({ stage: 'proposal', close_date: today }, today)).toBe(false)
    expect(isLate({ stage: 'new', close_date: '2026-12-01' }, today)).toBe(false)
  })

  it('is false for won and lost deals', () => {
    expect(isLate({ stage: 'won', close_date: '2026-01-01' }, today)).toBe(false)
    expect(isLate({ stage: 'lost', close_date: '2026-01-01' }, today)).toBe(false)
  })
})

describe('stages', () => {
  it('are in order with their usual probabilities', () => {
    expect(STAGES.map((s) => s.key)).toEqual(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'])
    expect(STAGES.map((s) => usualProbability(s.key))).toEqual([10, 25, 50, 75, 100, 0])
    expect(stageOf('negotiation').label).toBe('Negotiation')
  })
})

describe('expected', () => {
  it('is value times probability, rounded to the dollar', () => {
    expect(expected({ value: 38500, probability: 25 })).toBe(9625)
    expect(expected({ value: 999, probability: 50 })).toBe(500)
  })
})
