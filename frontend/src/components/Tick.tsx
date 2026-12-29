import { Check } from 'lucide-react'
import styles from './Tick.module.css'

export default function Tick({ done, onClick }: { done: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label="Mark done"
      className={styles.tick}
      onClick={onClick}
    >
      <Check size={13} strokeWidth={3} aria-hidden="true" />
    </button>
  )
}
