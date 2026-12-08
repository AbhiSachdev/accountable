import { Link } from 'react-router'
import { ICONS } from '../../components/Timeline'
import { ago, dateTime } from '../../lib/format'
import type { Activity } from '../../lib/types'
import styles from './dashboard.module.css'
import { on } from './FollowUps'

export default function RecentActivity({ entries }: { entries: Activity[] }) {
  return (
    <section className={`panel ${styles.recentPanel}`} aria-labelledby="recent-title">
      <h2 id="recent-title" className={`panel-title ${styles.recentTitle}`}>
        Recent activity
      </h2>
      {entries.length === 0 ? (
        <p className={styles.none}>Nothing logged yet.</p>
      ) : (
        <ul aria-label="Recent activity" className={styles.recent}>
          {entries.map((entry) => {
            const Icon = ICONS[entry.type]
            const link = on(entry)
            return (
              <li key={entry.id} className={styles.recentItem}>
                <time dateTime={entry.occurred_at} title={dateTime(entry.occurred_at)} className={styles.ago}>
                  {ago(entry.occurred_at)}
                </time>
                <span className={`${styles.recentIcon} ${entry.type === 'stage' ? styles.stageIcon : ''}`}>
                  <Icon size={15} aria-hidden="true" />
                </span>
                <div>
                  <p className={styles.what}>{entry.description}</p>
                  <Link className="link" to={link.to}>
                    {link.name}
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
