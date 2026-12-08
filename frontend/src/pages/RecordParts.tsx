import { Pencil, Trash2 } from 'lucide-react'
import styles from './Record.module.css'

export function EditDelete({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <button type="button" className="button quiet" onClick={onEdit}>
        <Pencil size={16} aria-hidden="true" />
        Edit
      </button>
      <button type="button" className="button quiet" onClick={onDelete}>
        <Trash2 size={16} aria-hidden="true" />
        Delete
      </button>
    </>
  )
}

export function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.figure}>
      <div className={styles.figureLabel}>{label}</div>
      <div className={styles.figureValue}>{value}</div>
    </div>
  )
}
