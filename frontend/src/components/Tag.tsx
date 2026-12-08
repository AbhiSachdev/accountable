import type { ReactNode } from 'react'
import { date } from '../lib/format'
import { stageOf, statusOf } from '../lib/stages'
import type { Stage, Status } from '../lib/types'
import styles from './Tag.module.css'

export default function Tag({ tint, ink, children }: { tint: string; ink: string; children: ReactNode }) {
  return (
    <span className={styles.tag} style={{ background: tint, color: ink }}>
      {children}
    </span>
  )
}

export function StageTag({ stage }: { stage: Stage }) {
  const info = stageOf(stage)
  return (
    <Tag tint={info.tint} ink={info.ink}>
      {info.label}
    </Tag>
  )
}

export function StatusTag({ status }: { status: Status }) {
  const info = statusOf(status)
  return (
    <Tag tint={info.tint} ink={info.ink}>
      {info.label}
    </Tag>
  )
}

export function LateTag() {
  return (
    <Tag tint="var(--raspberry-tint)" ink="var(--raspberry-ink)">
      Late
    </Tag>
  )
}

export function FollowUpTag({ due, done, today }: { due: string; done: boolean; today: string }) {
  const text = due === today ? 'Due today' : `Follow up ${date(due)}`
  if (done) return <Tag tint="var(--lost-tint)" ink="var(--lost-ink)">{text}</Tag>
  if (due < today) return <Tag tint="var(--raspberry-tint)" ink="var(--raspberry-ink)">{text}</Tag>
  if (due === today) return <Tag tint="var(--sea-tint)" ink="var(--sea-ink)">{text}</Tag>
  return <Tag tint="var(--page)" ink="var(--midnight)">{text}</Tag>
}
