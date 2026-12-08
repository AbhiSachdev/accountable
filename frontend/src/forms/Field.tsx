import { useId, type ReactNode } from 'react'
import styles from './Form.module.css'

type Props = {
  label: string
  error?: string
  wide?: boolean
  children: (id: string, describedBy: string | undefined) => ReactNode
}

export default function Field({ label, error, wide, children }: Props) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={wide ? `${styles.field} ${styles.wide}` : styles.field}>
      <label htmlFor={id}>{label}</label>
      {children(id, error ? errorId : undefined)}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}

export function FormActions({ onCancel, saving }: { onCancel: () => void; saving?: boolean }) {
  return (
    <div className={styles.actions}>
      <button type="button" className="button quiet" onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="button" disabled={saving}>
        Save
      </button>
    </div>
  )
}
