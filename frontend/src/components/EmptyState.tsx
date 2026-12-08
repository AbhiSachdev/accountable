import { Plus } from 'lucide-react'
import styles from './EmptyState.module.css'

type Props = { text: string; addLabel?: string; onAdd?: () => void }

export default function EmptyState({ text, addLabel, onAdd }: Props) {
  return (
    <div className={styles.empty}>
      <p className={styles.text}>{text}</p>
      {addLabel && onAdd && (
        <button type="button" className="button" onClick={onAdd}>
          <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
          {addLabel}
        </button>
      )}
    </div>
  )
}
