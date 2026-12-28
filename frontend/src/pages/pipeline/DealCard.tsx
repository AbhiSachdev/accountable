import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarDays } from 'lucide-react'
import { useNavigate } from 'react-router'
import { LateTag } from '../../components/Tag'
import { initials, money, moneyShort, shortDate } from '../../lib/format'
import { isLate, isOpen, stageOf } from '../../lib/stages'
import type { DealRow } from '../../lib/types'
import styles from './board.module.css'

type Props = { deal: DealRow; today: string }

export function CardBody({ deal, today }: Props) {
  if (!isOpen(deal.stage)) {
    return (
      <>
        <div className={styles.name}>{deal.name}</div>
        <div className={styles.top}>
          <span className={styles.org}>{shortDate(deal.close_date)}</span>
          <span className={`${styles.value} ${styles.smallValue}`}>{moneyShort(deal.value)}</span>
        </div>
      </>
    )
  }
  const stage = stageOf(deal.stage)
  const late = isLate(deal, today)
  return (
    <>
      <div className={styles.top}>
        <span className={styles.name}>{deal.name}</span>
        <span className={styles.value}>{money(deal.value)}</span>
      </div>
      <div className={styles.org}>{deal.organization_name}</div>
      <div className={styles.foot}>
        <span className={styles.chip} style={{ background: stage.tint, color: stage.ink }}>
          {deal.probability}%
        </span>
        <span className={late ? `${styles.date} ${styles.late}` : styles.date}>
          {!late && <CalendarDays size={13} aria-hidden="true" />}
          {shortDate(deal.close_date)}
        </span>
        {late && <LateTag className={styles.lateTag} />}
        {deal.contact_name && (
          <span className={styles.avatar} title={deal.contact_name}>
            <span aria-hidden="true">{initials(deal.contact_name)}</span>
            <span className="visually-hidden">{deal.contact_name}</span>
          </span>
        )}
      </div>
    </>
  )
}

export default function DealCard({ deal, today }: Props) {
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    attributes: { roleDescription: 'deal card' },
  })
  const open = () => navigate(`/deals/${deal.id}`)
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${styles.card} ${isOpen(deal.stage) ? '' : styles.small} ${isDragging ? styles.placeholder : ''}`}
      data-name={deal.name}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(event) => (event.key === 'Enter' ? open() : listeners?.onKeyDown?.(event))}
    >
      <CardBody deal={deal} today={today} />
    </div>
  )
}
