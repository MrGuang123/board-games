import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { BackgroundMusic } from '@/components/BackgroundMusic'
import { AppRoutes } from '@/routers'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <div className="app-shell">
        <div className="app-shell__page"><AppRoutes /></div>
        <BackgroundMusic />
      </div>
    </BrowserRouter>
  </StrictMode>,
)
