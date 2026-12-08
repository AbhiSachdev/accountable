import { Link } from 'react-router'
import { count, money, moneyShort } from '../../lib/format'
import { stageOf } from '../../lib/stages'
import type { Dashboard } from '../../lib/types'
import styles from './dashboard.module.css'

type Props = Pick<Dashboard, 'open' | 'by_stage' | 'won' | 'win_rate'>

export default function MoneyPanels({ open, by_stage, won, win_rate }: Props) {
  return (
    <div className={styles.money}>
      <Link to="/pipeline" className={`panel ${styles.tile}`}>
        <h2 className={styles.tileTitle}>Expected revenue</h2>
        <p className={`mono ${styles.figure} ${styles.lead}`}>{money(open.expected)}</p>
        <p className={styles.note}>
          From {money(open.value)} in {count(open.count, 'open deal')}
        </p>
        <div className={styles.stack}>
          {by_stage
            .filter((s) => s.value > 0)
            .map((s) => (
              <span key={s.stage} style={{ flexGrow: s.value, background: stageOf(s.stage).color }} />
            ))}
        </div>
        <ul className={styles.legend}>
          {by_stage.map((s) => (
            <li key={s.stage}>
              <span className={styles.swatch} style={{ background: stageOf(s.stage).color }} />
              {stageOf(s.stage).label}
              <span className={`mono ${styles.legendValue}`}>{moneyShort(s.value)}</span>
            </li>
          ))}
        </ul>
      </Link>
      <div className={styles.pair}>
        <Link to="/deals" className={`panel ${styles.tile}`}>
          <h2 className={styles.tileTitle}>Revenue won</h2>
          <p className={`mono ${styles.figure}`}>{moneyShort(won.value)}</p>
          <p className={styles.note}>{count(won.count, 'deal')}, last 12 months</p>
        </Link>
        <Link to="/deals" className={`panel ${styles.tile}`}>
          <h2 className={styles.tileTitle}>Win rate</h2>
          {win_rate.rate === null ? (
            <p className={styles.noRate}>No deals closed yet</p>
          ) : (
            <>
              <p className={`mono ${styles.figure}`}>{win_rate.rate}%</p>
              <p className={styles.note}>
                {win_rate.won} won, {win_rate.lost} lost
              </p>
            </>
          )}
        </Link>
      </div>
    </div>
  )
}
