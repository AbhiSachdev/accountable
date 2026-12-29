import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import type { ApiError } from '../lib/api'
import { useMessage } from './Messages'

// Loads data for the whole app. When something can't be loaded, a message says so,
// once even if several lists fail together. A record that doesn't exist shows its own page instead.
export default function Data({ children }: { children: ReactNode }) {
  const show = useMessage()
  const [client] = useState(() => {
    let shownAt = 0
    const failed = (error: Error) => {
      if ((error as ApiError).status === 404 || Date.now() - shownAt < 6000) return
      shownAt = Date.now()
      show("Couldn't load the data. Check the app is running, then try again.")
    }
    return new QueryClient({
      queryCache: new QueryCache({ onError: failed }),
      defaultOptions: { queries: { retry: false } },
    })
  })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
