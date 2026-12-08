import { useState } from 'react'
import { statusOf } from '../complaints.js'
import { Icon } from '../components/Icon.jsx'
import { HotspotMap } from '../components/maps.jsx'
import { LOCALITIES, STATUSES } from '../data.js'
import { useText } from '../i18n.js'
import { useComplaints } from '../store.js'

export default function MapPage({ selectedId }) {
  const { lang, t, date } = useText()
  const complaints = useComplaints()
  const [filter, setFilter] = useState('all')
  const shown = filter === 'all' ? complaints : complaints.filter((c) => statusOf(c) === filter)
  const selected = shown.find((c) => c.id === selectedId)
  const placeOf = (c) => LOCALITIES.find((l) => l.id === c.localityId)[lang]
  const select = (id) => { location.hash = id ? `/map/${id}` : '/map' }

  return (
    <main className="map-page">
      <section className="hero">
        <h1>{t('heroTitle')}</h1>
        <a className="button bright" href="#/report">{t('report')}</a>
      </section>

      <section className="map-area">
        <HotspotMap complaints={shown} selected={selected} onSelect={select} />
        <p className="demo-label">{t('simulated')}</p>
        {selected && (
          <article className="details" aria-live="polite">
            <button className="close" onClick={() => select(null)} aria-label={t('close')}><Icon name="x" /></button>
            <span className={`tag ${statusOf(selected)}`}>{t(statusOf(selected))}</span>
            <h2>{t(selected.category)}</h2>
            <p>{selected.description[lang]}</p>
            {selected.photo && <img src={selected.photo} alt={t('photoAlt')} />}
            <p className="quiet">
              {selected.landmark[lang]}, {placeOf(selected)}<br />
              {t('severity')}: {t(selected.severity)}<br />
              {selected.id}, {date(selected.history[0].at)}<br />
              {t(selected.simulated ? 'simulatedOne' : 'yours')}
            </p>
          </article>
        )}
      </section>

      <section className="list-area">
        <div className="filters" role="group" aria-label={t('filterLabel')}>
          {['all', ...STATUSES].map((s) => (
            <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {t(s)} <span>{s === 'all' ? complaints.length : complaints.filter((c) => statusOf(c) === s).length}</span>
            </button>
          ))}
        </div>
        <p className="quiet legend">{t('bigMarker')}</p>
        {shown.length === 0 && <p className="empty">{t('none')}</p>}
        <ul className="spot-list">
          {shown.map((c) => (
            <li key={c.id}>
              <button aria-current={c.id === selectedId || undefined} onClick={() => select(c.id)}>
                <span className={`dot ${statusOf(c)}`} />
                <span><strong>{t(c.category)}</strong><small>{placeOf(c)}</small></span>
                <span className={`status-text ${statusOf(c)}`}>{t(statusOf(c))}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
