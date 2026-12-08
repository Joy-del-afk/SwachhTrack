import { useEffect, useState, useSyncExternalStore } from 'react'
import { Icon } from './components/Icon.jsx'
import { Dialog } from './components/ui.jsx'
import { LangContext, translate } from './i18n.js'
import HomePage from './pages/HomePage.jsx'
import MapPage from './pages/MapPage.jsx'
import MinePage from './pages/MinePage.jsx'
import PointsPage from './pages/PointsPage.jsx'
import ReportPage from './pages/ReportPage.jsx'
import SortPage from './pages/SortPage.jsx'
import TeamPage from './pages/TeamPage.jsx'
import { clearRound } from './round.js'
import { resetDemo } from './store.js'

const onHash = (run) => {
  addEventListener('hashchange', run)
  return () => removeEventListener('hashchange', run)
}

function savedLang() {
  try {
    return localStorage.getItem('swachhtrack-lang') === 'hi' ? 'hi' : 'en'
  } catch {
    return 'en'
  }
}

const PAGES = { map: MapPage, report: ReportPage, mine: MinePage, sort: SortPage, points: PointsPage, team: TeamPage }

export default function App() {
  // The address decides the page. After the first dash comes a detail: #map, #map-JBP-1001, #team-route
  const hash = useSyncExternalStore(onHash, () => location.hash.slice(1))
  const [page] = hash.split('-')
  const detail = hash.slice(page.length + 1) || undefined
  const Page = PAGES[page] ?? HomePage
  const [lang, setLang] = useState(savedLang)
  const [asking, setAsking] = useState(false)
  const [resetFailed, setResetFailed] = useState(false)
  const t = (key) => translate(lang, key)

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('swachhtrack-lang', lang)
    } catch {
      // The choice still works until the page is closed.
    }
  }, [lang])

  // The braces matter: newer browsers return a value from scrollTo, and React would treat it as a cleanup function.
  useEffect(() => { scrollTo(0, 0) }, [page])

  function reset() {
    try {
      resetDemo()
      clearRound()
      setAsking(false)
      location.hash = ''
    } catch {
      setResetFailed(true)
    }
  }

  const link = (to, icon, key) => (
    <a href={`#${to}`} aria-current={page === to ? 'page' : undefined}><Icon name={icon} />{t(key)}</a>
  )

  return (
    <LangContext value={lang}>
      <header className="top">
        <a className="brand" href="#home"><span className="mark" aria-hidden="true"><Icon name="check" /></span>SwachhTrack</a>
        <nav>
          {link('map', 'map', 'navMap')}
          {link('sort', 'recycle', 'navSort')}
          {link('report', 'plus', 'navReport')}
          {link('mine', 'list', 'navMine')}
          {link('points', 'trophy', 'navPoints')}
        </nav>
        <a className="button plain team-link" href="#team" aria-current={page === 'team' ? 'page' : undefined}><Icon name="team" /><span>{t('navTeam')}</span></a>
        <button className="button plain lang" lang={lang === 'hi' ? 'en' : 'hi'} onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}>
          {lang === 'hi' ? 'English' : 'हिन्दी'}
        </button>
      </header>
      <Page detail={detail} />
      <footer>
        <span>{t('footer')}</span>
        <span>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a></span>
        <button onClick={() => { setResetFailed(false); setAsking(true) }}>{t('reset')}</button>
      </footer>
      {asking && (
        <Dialog title={t('reset')} onClose={() => setAsking(false)}>
          <p>{t('resetAsk')}</p>
          {resetFailed && <p className="error" role="alert">{t('resetFailed')}</p>}
          <div className="actions">
            <button className="button dark" onClick={reset}>{t('reset')}</button>
            <button className="button plain" onClick={() => setAsking(false)}>{t('cancel')}</button>
          </div>
        </Dialog>
      )}
    </LangContext>
  )
}
