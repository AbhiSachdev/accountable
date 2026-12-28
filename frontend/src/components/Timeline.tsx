import * as Tooltip from '@radix-ui/react-tooltip'
import { ArrowRightLeft, Mail, Pencil, Phone, StickyNote, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { ago, dateTime } from '../lib/format'
import type { Activity } from '../lib/types'
import { FollowUpTag } from './Tag'
import Tick from './Tick'
import styles from './Timeline.module.css'

export const ICONS = { note: StickyNote, call: Phone, email: Mail, stage: ArrowRightLeft }

type Props = {
  entries: Activity[]
  today: string
  showOn?: 'deals' | 'all'
  onToggle: (entry: Activity) => void
  onEdit: (entry: Activity) => void
  onDelete: (entry: Activity) => void
}

function on(entry: Activity, showOn?: 'deals' | 'all') {
  if (entry.deal && showOn) return { to: `/deals/${entry.deal.id}`, name: entry.deal.name }
  if (entry.contact && showOn === 'all') return { to: `/contacts/${entry.contact.id}`, name: entry.contact.name }
  return null
}

export default function Timeline({ entries, today, showOn, onToggle, onEdit, onDelete }: Props) {
  if (entries.length === 0) return <p className={styles.empty}>Nothing logged yet.</p>
  return (
    <ul className={styles.list}>
      {entries.map((entry) => {
        const Icon = ICONS[entry.type]
        const link = on(entry, showOn)
        return (
          <li key={entry.id} className={styles.entry}>
            <span className={entry.type === 'stage' ? `${styles.icon} ${styles.stage}` : styles.icon}>
              <Icon size={15} aria-hidden="true" />
            </span>
            <div className={styles.body}>
              <p className={styles.text}>{entry.description}</p>
              <div className={styles.meta}>
                <Tooltip.Root>
                  <Tooltip.Trigger asChild>
                    <time dateTime={entry.occurred_at} className={styles.ago}>
                      {ago(entry.occurred_at)}
                    </time>
                  </Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content className={styles.tooltip} sideOffset={6}>
                      {dateTime(entry.occurred_at)}
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
                {link && (
                  <Link className="link" to={link.to}>
                    {link.name}
                  </Link>
                )}
                {entry.follow_up_date && (
                  <span className={styles.followUp}>
                    <Tick done={entry.done} onClick={() => onToggle(entry)} />
                    <FollowUpTag due={entry.follow_up_date} done={entry.done} today={today} />
                  </span>
                )}
              </div>
            </div>
            {entry.type !== 'stage' && (
              <div className={styles.actions}>
                <button type="button" className="icon-button" aria-label="Edit activity" onClick={() => onEdit(entry)}>
                  <Pencil size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Delete activity"
                  onClick={() => onDelete(entry)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
