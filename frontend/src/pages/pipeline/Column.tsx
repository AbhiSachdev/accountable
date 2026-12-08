import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { money, moneyShort } from '../../lib/format'
import { isOpen, stageOf } from '../../lib/stages'
import type { DealRow, Stage } from '../../lib/types'
import styles from './board.module.css'
import DealCard from './DealCard'

type Props = {
  stage: Stage
  deals: DealRow[]
  figures: { count: number; value: number; expected: number | null; share: number | null }
  today: string
  onAdd: (stage: Stage) => void
}

export default function Column({ stage, deals, figures, today, onAdd }: Props) {
  const info = stageOf(stage)
  const open = isOpen(stage)
  const { setNodeRef } = useDroppable({ id: stage })
  return (
    <section className={styles.column} aria-label={info.label}>
      <div className={styles.head}>
        <div className={styles.columnName}>
          <span className={styles.square} style={{ background: info.color }} />
          {info.label}
          <span className={styles.count}>{figures.count}</span>
        </div>
        <div className={styles.total} data-testid="column-total">
          {open ? money(figures.value) : moneyShort(figures.value)}
        </div>
        <div className={styles.expected}>{open ? `Expected ${money(figures.expected!)}` : 'All time'}</div>
        {open && (
          <div className={styles.share}>
            <i style={{ width: `${(figures.share! * 100).toFixed(1)}%`, background: info.color }} />
          </div>
        )}
        <button type="button" className={styles.add} onClick={() => onAdd(stage)}>
          <Plus size={15} aria-hidden="true" />
          Add deal
        </button>
      </div>
      <SortableContext id={stage} items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={styles.cards}>
          {deals.map((deal) => (
            <DealCard key={deal.id} deal={deal} today={today} />
          ))}
        </div>
      </SortableContext>
    </section>
  )
}
