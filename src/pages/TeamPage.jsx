import { Icon } from '../components/Icon.jsx'
import { useText } from '../i18n.js'
import TeamBins from './TeamBins.jsx'
import TeamReports from './TeamReports.jsx'
import TeamRoute from './TeamRoute.jsx'

const TABS = { reports: ['list', 'tabReports', TeamReports], route: ['route', 'tabRoute', TeamRoute], bins: ['bin', 'tabBins', TeamBins] }

export default function TeamPage({ detail }) {
  const { t } = useText()
  const [tab, ...rest] = (detail ?? 'reports').split('-')
  const open = TABS[tab] ? tab : 'reports'
  const Content = TABS[open][2]
  return (
    <main className="team">
      <nav className="tabs" aria-label={t('teamTabs')}>
        {Object.entries(TABS).map(([id, [icon, text]]) => (
          <a key={id} href={id === 'reports' ? '#team' : `#team-${id}`} aria-current={id === open ? 'page' : undefined}><Icon name={icon} />{t(text)}</a>
        ))}
      </nav>
      <Content start={rest[0]} />
    </main>
  )
}
