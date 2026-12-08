import { useEffect, useMemo, useRef, useState } from 'react'
import { cleanliness, isOpen, NEARLY_FULL } from '../city.js'
import { City3D } from '../components/City3D.jsx'
import { Icon } from '../components/Icon.jsx'
import { HotspotMap } from '../components/maps.jsx'
import { Ranking } from '../components/ui.jsx'
import { DEPOT } from '../data.js'
import { useText } from '../i18n.js'
import { loadNetwork, possibleStops, suggestedStops } from '../round.js'
import { planRound } from '../routing.js'
import { useBins, useComplaints, useEco } from '../store.js'
import { PickedBin, PickedReport } from './picked.jsx'
import { SortSearch } from './SortPage.jsx'

const LOOP_SECONDS = 95
const VIEW = { x: 2, z: 1, distance: 138, shift: 0.17, size: 1.15 }

export default function HomePage() {
  const { t } = useText()
  const complaints = useComplaints()
  const bins = useBins()
  const eco = useEco()
  const [plan, setPlan] = useState(null)
  const [picked, setPicked] = useState(null)
  const started = useRef(null)

  // The truck on this page drives today's suggested round again and again.
  useEffect(() => {
    let gone = false
    loadNetwork().then((net) => {
      const ids = suggestedStops(complaints, bins)
      const next = ids.length ? planRound(net, DEPOT, possibleStops(complaints, bins).filter((s) => ids.includes(s.id))) : null
      if (!gone) setPlan(next)
    })
    return () => { gone = true }
  }, [complaints, bins])

  const progress = (now) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return plan.length * 0.3
    started.current ??= now - LOOP_SECONDS * 85 // starts in the middle of the city
    return (((now - started.current) / 1000 / LOOP_SECONDS) % 1) * plan.length
  }

  const scores = useMemo(() => cleanliness(complaints, bins, { home: eco.home }).map((s, i) => ({ ...s, rank: i + 1 })), [complaints, bins, eco.home])
  const report = complaints.find((c) => c.id === picked)
  const bin = bins.find((b) => b.id === picked)
  const steps = [['loop1', '#report'], ['loop2', '#team-route'], ['loop3', '#team'], ['loop4', '#mine']]

  return (
    <main className="home">
      <section className="stage">
        <City3D
          complaints={complaints} bins={bins} plan={plan} progress={progress} selectedId={picked} onPick={setPicked} view={VIEW}
          fallback={<HotspotMap layer="reports" complaints={complaints} bins={bins} selectedId={report?.id} onSelect={setPicked} />}
        />
        <div className="pitch">
          <h1>{t('heroTitle')}</h1>
          <p>{t('homeLead')}</p>
          <div className="actions">
            <a className="button dark big" href="#report">{t('report')}</a>
            <a className="button plain big" href="#map">{t('homeMap')}</a>
          </div>
          <dl className="now">
            <div><dd>{complaints.filter(isOpen).length}</dd><dt>{t('homeOpen')}</dt></div>
            <div><dd>{bins.filter((b) => b.fill >= NEARLY_FULL).length}</dd><dt>{t('homeBins')}</dt></div>
            <div><dd>{plan ? Math.round(plan.reportedKm - plan.km) : '0'}</dd><dt>{t('homeSaved')}</dt></div>
          </dl>
        </div>
        <p className="stage-note"><strong>{t('simulatedCity')}</strong> {t('homeDrag')}</p>
        {report && <PickedReport report={report} onClose={() => setPicked(null)} link />}
        {bin && <PickedBin bin={bin} onClose={() => setPicked(null)} />}
      </section>

      <section className="loop">
        <h2>{t('loopTitle')}</h2>
        <ol>
          {steps.map(([key, to], i) => (
            <li key={key}>
              <span className="number" aria-hidden="true">{i + 1}</span>
              <h3>{t(key)}</h3>
              <p>{t(`${key}Text`)}</p>
              <a href={to} aria-label={`${t('loopTry')}: ${t(key)}`}>{t('loopTry')}</a>
            </li>
          ))}
        </ol>
      </section>

      <section className="duo">
        <div className="ask">
          <h2>{t('homeSortTitle')}</h2>
          <SortSearch onPick={(id) => { location.hash = `sort-${id}` }} />
          <a className="button bright" href="#sort"><Icon name="camera" />{t('sortPhoto')}</a>
        </div>
        <div className="standing">
          <h2>{t('homeRankTitle')}</h2>
          <Ranking scores={scores.slice(0, 5)} home={eco.home} />
          <a href="#points">{t('homeRankAll')}</a>
        </div>
      </section>

      <section className="truth">
        <h2>{t('truthTitle')}</h2>
        <dl>
          <div><dt>{t('truthReal')}</dt><dd>{t('truthRealText')}</dd></div>
          <div><dt>{t('truthSim')}</dt><dd>{t('truthSimText')}</dd></div>
        </dl>
      </section>
    </main>
  )
}
