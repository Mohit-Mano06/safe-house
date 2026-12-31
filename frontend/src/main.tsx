import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './cursor.css'
import './components/cards.css'
import { navigate } from './routes/navigation'

// Normalize legacy links before mounting the animated frontend.
if (location.hash === '#login' || !['/', '/login', '/register', '/projects'].includes(location.pathname)) {
  navigate('/login', true)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
