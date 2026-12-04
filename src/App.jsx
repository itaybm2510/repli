import { useEffect, useState } from 'react'
import Landing from './pages/Landing.jsx'
import ReportPage from './pages/ReportPage.jsx'
import ReviewPage from './pages/ReviewPage.jsx'
import Admin from './pages/Admin.jsx'
import Legal from './pages/Legal.jsx'
import { ToastProvider } from './components/ui.jsx'

const LEGAL_PAGES = ['terms', 'privacy', 'accessibility']

function useRoute() {
  const read = () => {
    const params = new URLSearchParams(window.location.search)
    const hash = window.location.hash.replace('#', '')
    if (params.get('report')) return { name: 'report', id: params.get('report') }
    if (params.get('r')) return { name: 'review', slug: params.get('r') }
    if (hash === 'admin') return { name: 'admin' }
    if (LEGAL_PAGES.includes(hash)) return { name: 'legal', page: hash }
    return { name: 'landing' }
  }
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => {
      const next = read()
      setRoute((prev) => {
        if (prev.name !== next.name || prev.page !== next.page) window.scrollTo(0, 0)
        return next
      })
    }
    window.addEventListener('hashchange', on)
    window.addEventListener('popstate', on)
    return () => { window.removeEventListener('hashchange', on); window.removeEventListener('popstate', on) }
  }, [])
  return route
}

export default function App() {
  const route = useRoute()
  return (
    <ToastProvider>
      {route.name === 'report' && <ReportPage id={route.id} />}
      {route.name === 'review' && <ReviewPage slug={route.slug} />}
      {route.name === 'admin' && <Admin />}
      {route.name === 'legal' && <Legal page={route.page} />}
      {route.name === 'landing' && <Landing />}
    </ToastProvider>
  )
}
