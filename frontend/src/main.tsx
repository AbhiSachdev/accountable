import '@fontsource/instrument-sans/400.css'
import '@fontsource/instrument-sans/500.css'
import '@fontsource/instrument-sans/600.css'
import '@fontsource/instrument-sans/700.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/600.css'
import './styles/theme.css'
import './styles/global.css'

import * as Tooltip from '@radix-ui/react-tooltip'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import Data from './components/Data'
import { MessagesProvider } from './components/Messages'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MessagesProvider>
      <Data>
        <BrowserRouter>
          <Tooltip.Provider delayDuration={300}>
            <App />
          </Tooltip.Provider>
        </BrowserRouter>
      </Data>
    </MessagesProvider>
  </StrictMode>,
)
