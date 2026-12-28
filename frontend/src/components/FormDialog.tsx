import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import styles from './Dialog.module.css'

// Of a set of radio buttons, only the chosen one: Space on another would change the choice.
const FIELDS = 'input:not([type=radio]), input:checked, select, textarea'

// Otherwise the dialog opens on its Close button, which comes first.
function focusFirstField(event: Event) {
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).querySelector<HTMLElement>(FIELDS)?.focus()
}

type Props = { title: string; open: boolean; onClose: () => void; children: ReactNode }

export default function FormDialog({ title, open, onClose, children }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`${styles.dialog} ${styles.form}`}
          aria-describedby={undefined}
          onOpenAutoFocus={focusFirstField}
        >
          <div className={styles.head}>
            <Dialog.Title className={styles.title}>{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="Close">
              <X size={18} aria-hidden="true" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
