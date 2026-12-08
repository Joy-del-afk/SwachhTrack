import { useEffect, useState, useSyncExternalStore } from 'react'
import { Icon } from './components/Icon.jsx'
import { LangContext, translate } from './i18n.js'
import MapPage from './pages/MapPage.jsx'
import MinePage from './pages/MinePage.jsx'
import ReportPage from './pages/ReportPage.jsx'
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

export default function App() {
  // The address decides the page: #/map, #/map/JBP-1001, #/report, #/mine
  const hash = useSyncExternalStore(onHash, () => location.hash)
  const [, page = 'map', id] = hash.split('/')
  const [lang, setLang] = useState(savedLang)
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
    if (!confirm(t('resetAsk'))) return
    try {
      resetDemo()
    } catch {
      alert(t('resetFailed'))
    }
  }

  const link = (to, icon, key) => (
    <a href={`#/${to}`} aria-current={page === to ? 'page' : undefined}><Icon name={icon} />{t(key)}</a>
  )

  return (
    <LangContext value={lang}>
      <header className="top">
        <a className="brand" href="#/map">SwachhTrack</a>
        <nav>
          {link('map', 'map', 'navMap')}
          {link('report', 'plus', 'navReport')}
          {link('mine', 'list', 'navMine')}
        </nav>
        <button className="button plain" lang={lang === 'hi' ? 'en' : 'hi'} onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}>
          {lang === 'hi' ? 'English' : 'हिन्दी'}
        </button>
      </header>
      {page === 'report' ? <ReportPage /> : page === 'mine' ? <MinePage sentId={id} /> : <MapPage selectedId={id} />}
      <footer>
        <span>{t('footer')}</span>
        <button onClick={reset}>{t('reset')}</button>
      </footer>
    </LangContext>
  )
}
