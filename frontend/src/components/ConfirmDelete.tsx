import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { DeleteMessage } from '../lib/deleteMessages'
import styles from './Dialog.module.css'

type Props = {
  what: string
  message: DeleteMessage | undefined
  onConfirm: () => void
  onClose: () => void
  busy?: boolean
}

export default function ConfirmDelete({ what, message, onConfirm, onClose, busy }: Props) {
  const refused = message && !message.allowed
  return (
    <AlertDialog.Root open onOpenChange={(next) => !next && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={styles.overlay} />
        <AlertDialog.Content className={styles.dialog}>
          <AlertDialog.Title className={styles.title}>
            {refused ? `This ${what} can't be deleted` : `Delete ${what}`}
          </AlertDialog.Title>
          <AlertDialog.Description className={styles.text}>
            {message?.text ?? 'Checking what goes with it…'}
          </AlertDialog.Description>
          <div className={styles.actions}>
            {refused ? (
              <AlertDialog.Cancel className="button">Close</AlertDialog.Cancel>
            ) : (
              <>
                <AlertDialog.Cancel className="button quiet">Cancel</AlertDialog.Cancel>
                <button type="button" className="button danger" disabled={!message || busy} onClick={onConfirm}>
                  Delete
                </button>
              </>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
