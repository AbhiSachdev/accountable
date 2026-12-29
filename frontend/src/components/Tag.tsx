import type { ReactNode } from 'react'
import { date } from '../lib/format'
import { stageOf, statusOf } from '../lib/stages'
import type { Stage, Status } from '../lib/types'
import styles from './Tag.module.css'

type TagProps = { tint: string; ink: string; className?: string; children: ReactNode }

export default function Tag({ tint, ink, className = '', children }: TagProps) {
  return (
    <span className={`${styles.tag} ${className}`} style={{ background: tint, color: ink }}>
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

export function LateTag({ className }: { className?: string }) {
  return (
    <Tag tint="var(--raspberry-tint)" ink="var(--raspberry-ink)" className={className}>
      Late
    </Tag>
  )
}

export function FollowUpTag({ due, done, today }: { due: string; done: boolean; today: string }) {
  const text = due === today ? 'Due today' : `Follow up ${date(due)}`
  if (done)
    return (
      <Tag tint="var(--lost-tint)" ink="var(--lost-ink)">
        {text}
      </Tag>
    )
  if (due < today)
    return (
      <Tag tint="var(--raspberry-tint)" ink="var(--raspberry-ink)">
        {text}
      </Tag>
    )
  if (due === today)
    return (
      <Tag tint="var(--sea-tint)" ink="var(--sea-ink)">
        {text}
      </Tag>
    )
  return (
    <Tag tint="var(--page)" ink="var(--midnight)">
      {text}
    </Tag>
  )
}
