import * as Tooltip from '@radix-ui/react-tooltip'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'

function App({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <Tooltip.Provider>{children}</Tooltip.Provider>
    </MemoryRouter>
  )
}

export function renderInApp(ui: ReactNode) {
  return render(ui, { wrapper: App })
}
