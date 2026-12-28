import { Plus } from 'lucide-react'
import { money } from '../../lib/format'
import { OPEN_STAGES, stageOf } from '../../lib/stages'
import type { Stage } from '../../lib/types'
import styles from './board.module.css'

type Props = {
  open: { count: number; value: number; expected: number }
  values: Record<Stage, number>
  onAdd: () => void
}

export default function BoardHeader({ open, values, onAdd }: Props) {
  return (
    <section className={styles.deck}>
      <div className={styles.deckTop}>
        <div>
          <h1 className={styles.title}>Pipeline</h1>
          <p className={styles.deckLabel}>{open.count} open deals</p>
        </div>
        <div>
          <p className={styles.deckLabel}>Open value</p>
          <p className={styles.deckValue} data-testid="open-value">
            {money(open.value)}
          </p>
        </div>
        <div>
          <p className={styles.deckLabel}>Expected revenue</p>
          <p className={styles.deckValue} data-testid="open-expected">
            {money(open.expected)}
          </p>
        </div>
        <button type="button" className="button" onClick={onAdd}>
          <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
          Add deal
        </button>
      </div>
      <div className={styles.strip}>
        {OPEN_STAGES.filter((stage) => values[stage] > 0).map((stage) => {
          const info = stageOf(stage)
          return (
            <div
              key={stage}
              className={styles.segment}
              style={{ flex: values[stage], background: info.color, color: info.on }}
            >
              <span className={styles.segmentName}>{info.label}</span>
              <span className={styles.segmentShare}>{Math.round((100 * values[stage]) / open.value)}%</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
