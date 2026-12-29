import type { Stage, Status } from './types'

type StageInfo = {
  key: Stage
  label: string
  probability: number
  color: string
  tint: string
  ink: string
  on: string
}

export const STAGES: StageInfo[] = [
  {
    key: 'new',
    label: 'New',
    probability: 10,
    color: 'var(--sea)',
    tint: 'var(--sea-tint)',
    ink: 'var(--sea-ink)',
    on: 'var(--midnight)',
  },
  {
    key: 'qualified',
    label: 'Qualified',
    probability: 25,
    color: 'var(--marigold)',
    tint: 'var(--marigold-tint)',
    ink: 'var(--marigold-ink)',
    on: 'var(--midnight)',
  },
  {
    key: 'proposal',
    label: 'Proposal',
    probability: 50,
    color: 'var(--coral)',
    tint: 'var(--coral-tint)',
    ink: 'var(--coral-ink)',
    on: 'var(--midnight)',
  },
  {
    key: 'negotiation',
    label: 'Negotiation',
    probability: 75,
    color: 'var(--cerulean)',
    tint: 'var(--cerulean-tint)',
    ink: 'var(--cerulean-ink)',
    on: 'var(--on-cerulean)',
  },
  {
    key: 'won',
    label: 'Won',
    probability: 100,
    color: 'var(--inverse)',
    tint: 'var(--won-tint)',
    ink: 'var(--ink)',
    on: 'var(--on-inverse)',
  },
  {
    key: 'lost',
    label: 'Lost',
    probability: 0,
    color: 'var(--lost)',
    tint: 'var(--lost-tint)',
    ink: 'var(--lost-ink)',
    on: 'var(--midnight)',
  },
]

export const OPEN_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation']

export function stageOf(key: Stage): StageInfo {
  return STAGES.find((s) => s.key === key)!
}

export function usualProbability(key: Stage): number {
  return stageOf(key).probability
}

export function isOpen(stage: Stage): boolean {
  return OPEN_STAGES.includes(stage)
}

export function isLate(deal: { stage: Stage; close_date: string }, today: string): boolean {
  return isOpen(deal.stage) && deal.close_date < today
}

export const STATUSES: { key: Status; label: string; tint: string; ink: string }[] = [
  { key: 'lead', label: 'Lead', tint: 'var(--coral-tint)', ink: 'var(--coral-ink)' },
  { key: 'qualified', label: 'Qualified', tint: 'var(--marigold-tint)', ink: 'var(--marigold-ink)' },
  { key: 'customer', label: 'Customer', tint: 'var(--sea-tint)', ink: 'var(--sea-ink)' },
]

export function statusOf(key: Status) {
  return STATUSES.find((s) => s.key === key)!
}

export function expected(deal: { value: number; probability: number }): number {
  return Math.round((deal.value * deal.probability) / 100)
}
