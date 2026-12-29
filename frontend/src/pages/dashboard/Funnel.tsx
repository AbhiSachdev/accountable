import { moneyShort } from '../../lib/format'
import { stageOf } from '../../lib/stages'
import type { Dashboard } from '../../lib/types'
import styles from './dashboard.module.css'

// Each bar's width follows its value, centered, so the stages narrow like a funnel.
export default function Funnel({ steps }: { steps: Dashboard['funnel'] }) {
  const top = Math.max(...steps.map((s) => s.value), 1)
  return (
    <section className={`panel ${styles.funnelPanel}`} aria-labelledby="funnel-title">
      <header className={styles.head}>
        <h2 id="funnel-title" className="panel-title">
          Pipeline funnel
        </h2>
        <p className={styles.note}>Value at each stage or past it</p>
      </header>
      <ol aria-label="Pipeline funnel" className={styles.funnel}>
        {steps.map((s) => {
          const stage = stageOf(s.stage)
          return (
            <li
              key={s.stage}
              className={styles.step}
              style={{ width: `${Math.max(46, (100 * s.value) / top)}%`, background: stage.color, color: stage.on }}
            >
              <span>
                {stage.label} <small className={styles.stepCount}>{s.count}</small>
              </span>
              <span className={styles.stepValue}>{moneyShort(s.value)}</span>
            </li>
          )
        })}
      </ol>
      <p className={styles.caption}>Open deals plus deals won in the last 12 months</p>
    </section>
  )
}
