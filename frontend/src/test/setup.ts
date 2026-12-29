import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { TODAY } from './samples'
import { saves, server } from './server'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T10:30:00`) })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  saves.length = 0
  localStorage.clear()
  delete document.documentElement.dataset.theme
  vi.useRealTimers()
})

afterAll(() => server.close())
