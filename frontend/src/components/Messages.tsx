import * as Toast from '@radix-ui/react-toast'
import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import styles from './Messages.module.css'

const ShowMessage = createContext<(text: string) => void>(() => {})

export function useMessage() {
  return useContext(ShowMessage)
}

export function MessagesProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<{ id: number; text: string }[]>([])
  const show = useCallback(
    (text: string) => setMessages((list) => [...list, { id: Date.now() + Math.random(), text }]),
    [],
  )
  const close = (id: number) => setMessages((list) => list.filter((m) => m.id !== id))

  return (
    <ShowMessage.Provider value={show}>
      <Toast.Provider duration={6000} label="Messages">
        {children}
        {messages.map((m) => (
          <Toast.Root key={m.id} className={styles.message} onOpenChange={(open) => !open && close(m.id)}>
            <Toast.Description>{m.text}</Toast.Description>
            <Toast.Close className="icon-button" aria-label="Dismiss">
              <X size={16} aria-hidden="true" />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport className={styles.viewport} label="Messages ({hotkey})" />
      </Toast.Provider>
    </ShowMessage.Provider>
  )
}
