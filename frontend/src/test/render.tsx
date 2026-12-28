import * as Tooltip from '@radix-ui/react-tooltip'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import App from '../App'
import Data from '../components/Data'
import { MessagesProvider } from '../components/Messages'

function Surroundings({ children, path = '/' }: { children: ReactNode; path?: string }) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Tooltip.Provider>{children}</Tooltip.Provider>
    </MemoryRouter>
  )
}

export function renderInApp(ui: ReactNode) {
  return render(ui, { wrapper: Surroundings })
}

// The whole app, opened at a path, on the sample data in samples.ts.
export function openApp(path: string) {
  return render(
    <MessagesProvider>
      <Data>
        <Surroundings path={path}>
          <App />
        </Surroundings>
      </Data>
    </MessagesProvider>,
  )
}
