import { useLayoutEffect } from 'react'
import LoginPage from './pages/LoginPage'
import { Landing } from './pages/Landing'
import { Projects } from './pages/Projects'
import { useRoute, navigate } from './pages/navigation'
import './pages/base.css'
import './pages/auth.css'
import './pages/projects.css'

// Preview screens use sample data until the shared router and auth guard land.
export default function App() {
  const path = useRoute()
  useLayoutEffect(() => {
    if (location.hash === '#login') navigate('/login', true)
    window.scrollTo(0, 0)
  }, [path])
  if (path === '/') return <Landing covered={false} />
  if (path === '/projects') return <Projects />
  return (
    <div id="loginView">
      <a className="home-link" href="/">← Home</a>
      <LoginPage onPreview={() => navigate('/projects', true)} />
    </div>
  )
}
