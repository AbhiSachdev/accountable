import { differenceInCalendarDays, parseISO } from 'date-fns'
import { CalendarDays, Clock } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import Tick from '../../components/Tick'
import { shortDate } from '../../lib/format'
import type { Activity } from '../../lib/types'
import styles from './dashboard.module.css'

type Key = 'overdue' | 'upcoming'
type Leaving = { entry: Activity; index: number }
type Props = { overdue: Activity[]; upcoming: Activity[]; today: string; onTick: (entry: Activity) => void }

function due(day: string, today: string) {
  const days = differenceInCalendarDays(parseISO(day), parseISO(today))
  if (days < 0) return { text: `${-days} ${days === -1 ? 'day' : 'days'} late`, tone: styles.late }
  if (days === 0) return { text: 'Due today', tone: styles.today }
  return { text: days === 1 ? 'Tomorrow' : shortDate(day), tone: '' }
}

export function on(entry: Activity) {
  return entry.deal
    ? { to: `/deals/${entry.deal.id}`, name: entry.deal.name }
    : { to: `/contacts/${entry.contact!.id}`, name: entry.contact!.name }
}

// A ticked follow-up keeps its place, ticked, until it has faded out, even once the saved list has dropped it.
function withLeaving(entries: Activity[], leaving: Leaving[]) {
  const shown = entries.filter((entry) => !leaving.some((l) => l.entry.id === entry.id))
  for (const l of [...leaving].sort((a, b) => a.index - b.index)) shown.splice(l.index, 0, l.entry)
  return shown
}

export default function FollowUps({ overdue, upcoming, today, onTick }: Props) {
  const [leaving, setLeaving] = useState<Record<Key, Leaving[]>>({ overdue: [], upcoming: [] })
  const lists = { overdue: withLeaving(overdue, leaving.overdue), upcoming: withLeaving(upcoming, leaving.upcoming) }

  function tick(key: Key, entry: Activity, index: number) {
    setLeaving((current) => ({ ...current, [key]: [...current[key], { entry, index }] }))
    onTick(entry)
  }

  function gone(key: Key, id: number) {
    setLeaving((current) => ({ ...current, [key]: current[key].filter((l) => l.entry.id !== id) }))
  }

  function column(key: Key, title: string, Icon: typeof Clock, empty: string) {
    return (
      <div>
        <h3 className={`${styles.listTitle} ${key === 'overdue' ? styles.overdueTitle : ''}`}>
          <Icon size={15} aria-hidden="true" />
          {title}
          <span className={styles.count}>{(key === 'overdue' ? overdue : upcoming).length}</span>
        </h3>
        {lists[key].length === 0 ? (
          <p className={styles.none}>{empty}</p>
        ) : (
          <ul aria-label={title} className={styles.followUpList}>
            {lists[key].map((entry, index) => {
              const ticked = leaving[key].some((l) => l.entry.id === entry.id)
              const link = on(entry)
              const when = due(entry.follow_up_date!, today)
              return (
                <li
                  key={entry.id}
                  className={`${styles.followUp} ${ticked ? styles.leaving : ''}`}
                  onAnimationEnd={() => gone(key, entry.id)}
                >
                  <Tick done={ticked} onClick={() => !ticked && tick(key, entry, index)} />
                  <div>
                    <p className={styles.what}>{entry.description}</p>
                    <p className={styles.meta}>
                      <Link className="link" to={link.to}>
                        {link.name}
                      </Link>
                      <span className={`mono ${styles.due} ${when.tone}`}>{when.text}</span>
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  const nothing = lists.overdue.length === 0 && lists.upcoming.length === 0
  return (
    <section className={`panel ${styles.followUps}`} aria-labelledby="follow-ups-title">
      <header className={styles.head}>
        <h2 id="follow-ups-title" className="panel-title">
          Follow-ups
        </h2>
        {!nothing && (
          <p className={styles.note}>
            {overdue.length} overdue, {upcoming.length} due this week
          </p>
        )}
      </header>
      {nothing ? (
        <p className={styles.nothing}>Nothing due this week.</p>
      ) : (
        <div className={styles.lists}>
          {column('overdue', 'Overdue', Clock, 'Nothing overdue.')}
          {column('upcoming', 'Next 7 days', CalendarDays, 'Nothing due this week.')}
        </div>
      )}
    </section>
  )
}
