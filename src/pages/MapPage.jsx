import { useMemo, useState } from 'react'
import { binLevel, isOpen } from '../city.js'
import { statusOf } from '../complaints.js'
import { HEAT_COLOURS, recent } from '../components/heat.js'
import { City3D } from '../components/City3D.jsx'
import { HotspotMap } from '../components/maps.jsx'
import { placeName, Switch } from '../components/ui.jsx'
import { LOCALITIES, STATUSES } from '../data.js'
import { useText } from '../i18n.js'
import { useBins, useComplaints } from '../store.js'
import { PickedBin, PickedReport } from './picked.jsx'

const VIEW = { x: 0, z: 4, distance: 190, shift: 0, size: 1.25 }

export default function MapPage({ detail: selectedId }) {
  const { lang, t } = useText()
  const complaints = useComplaints()
  const bins = useBins()
  const [layer, setLayer] = useState(selectedId?.startsWith('BIN') ? 'bins' : 'reports')
  const [filter, setFilter] = useState('all')
  // Open reports first, so what needs attention is at the top.
  const sorted = useMemo(() => complaints.toSorted((a, b) => isOpen(b) - isOpen(a)), [complaints])
  const shown = filter === 'all' ? sorted : sorted.filter((c) => statusOf(c) === filter)
  const select = (id) => { location.hash = id ? `map-${id}` : 'map' }
  const listed = layer === 'reports' || layer === 'city'
  const report = listed && shown.find((c) => c.id === selectedId)
  const bin = (layer === 'bins' || layer === 'city') && bins.find((b) => b.id === selectedId)
  const counts = LOCALITIES.map((l) => ({ id: l.id, n: recent(complaints).filter((c) => c.localityId === l.id).length })).sort((a, b) => b.n - a.n)

  return (
    <main className="map-page">
      <section className="hero">
        <h1>{t('heroTitle')}</h1>
        <a className="button bright" href="#report">{t('report')}</a>
      </section>

      <section className="map-area">
        {layer === 'city'
          ? <City3D complaints={shown} bins={bins} plan={null} selectedId={report?.id ?? bin?.id} onPick={select} view={VIEW}
              fallback={<HotspotMap layer="reports" complaints={shown} bins={bins} selectedId={report?.id} onSelect={select} />} />
          : <HotspotMap layer={layer} complaints={layer === 'heat' ? complaints : shown} bins={bins} selectedId={report?.id ?? bin?.id} onSelect={select} />}
        <p className="demo-label">{t('simulated')}</p>
        {report && <PickedReport report={report} onClose={() => select(null)} />}
        {bin && <PickedBin bin={bin} onClose={() => select(null)} />}
      </section>

      <section className="list-area">
        <Switch label={t('layerLabel')} value={layer} onChange={(next) => { setLayer(next); select(null) }}
          options={[['reports', t('layerReports')], ['city', t('layerCity')], ['heat', t('layerHeat')], ['bins', t('layerBins')]]} />

        {listed && (
          <>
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
                    <span><strong>{t(c.category)}</strong><small>{placeName(c.localityId, lang)}</small></span>
                    <span className={`status-text ${statusOf(c)}`}>{t(statusOf(c))}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {layer === 'heat' && (
          <div className="layer-text">
            <h2>{t('heatTitle')}</h2>
            <p className="quiet">{t('heatText')}</p>
            <div className="heat-key">
              <span className="heat-bar" style={{ background: `linear-gradient(90deg, ${HEAT_COLOURS.join(', ')})` }} />
              <span>{t('heatFew')}</span><span>{t('heatMany')}</span>
            </div>
            <ol className="counts">
              {counts.map((c) => (
                <li key={c.id}>
                  <span>{placeName(c.id, lang)}</span>
                  <span className="bar" aria-hidden="true"><span style={{ width: `${(c.n / Math.max(1, counts[0].n)) * 100}%` }} /></span>
                  <strong aria-label={t('heatCount', { n: c.n })}>{c.n}</strong>
                </li>
              ))}
            </ol>
          </div>
        )}

        {layer === 'bins' && (
          <div className="layer-text">
            <h2>{t('binsTitle')}</h2>
            <p className="quiet">{t('binsMapText')}</p>
            <ul className="spot-list">
              {bins.toSorted((a, b) => b.fill - a.fill).map((b) => (
                <li key={b.id}>
                  <button aria-current={b.id === selectedId || undefined} onClick={() => select(b.id)}>
                    <span className={`dot level-${binLevel(b.fill)}`} />
                    <span><strong>{placeName(b.localityId, lang)}</strong><small>{b.id}</small></span>
                    <span className={`status-text level-${binLevel(b.fill)}`}>{t('binFull', { n: b.fill })}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  )
}
