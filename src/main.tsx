import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import WsTestApp from './WsTestApp.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WsTestApp />
  </StrictMode>,
)
