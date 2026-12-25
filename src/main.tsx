/** Browser entry point: initialize React and mount the top-level application. */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// index.html provides this mount point; StrictMode helps expose unsafe React lifecycles in development.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
