import { useEffect, useState } from 'react'
import { City3D } from '../components/City3D.jsx'
import { Icon } from '../components/Icon.jsx'
import { RouteMap } from '../components/maps.jsx'
import { placeName, Switch } from '../components/ui.jsx'
import { useText } from '../i18n.js'
import { blockRoadAhead, clearRound, drive, getProgress, makePlan, newUrgentStop, pause, possibleStops, setSpeed, suggestedStops, useRound } from '../round.js'
import { MAX_STOPS, MINUTES_PER_STOP, minutesFor, ordersFor, SPEED_KMH } from '../routing.js'
import { useBins, useComplaints } from '../store.js'

const VIEW = { x: -3, z: 6, distance: 235, shift: 0, size: 1.4 }
const km = (n) => n.toFixed(1)

export default function TeamRoute() {
  const { lang, t } = useText()
  const complaints = useComplaints()
  const bins = useBins()
  const round = useRound()
  const { plan, state, done } = round
  const [chosen, setChosen] = useState(() => plan?.stops.map((s) => s.id) ?? suggestedStops(complaints, bins))
  const [choosing, setChoosing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(null)
  const [view, setView] = useState('streets')

  async function attempt(run, message) {
    setBusy(true)
    setProblem(null)
    try {
      if (!(await run())) setProblem(message)
      return true
    } catch (error) {
      console.error(error)
      setProblem('errSave')
    } finally {
      setBusy(false)
    }
  }
  const planIt = (ids, urgentFirst) => attempt(() => makePlan(ids, urgentFirst), 'roundUnreachable')

  // Opens with a ready plan for what is most urgent.
  useEffect(() => { if (!plan && chosen.length) planIt(chosen, false) }, [])

  const all = possibleStops(complaints, bins)
  const toggle = (id) => setChosen((list) => (list.includes(id) ? list.filter((i) => i !== id) : [...list, id]))
  const group = (kind, title) => (
    <fieldset>
      <legend>{title}</legend>
      {all.filter((s) => s.kind === kind).map((s) => (
        <label key={s.id} className="stop-choice">
          <input type="checkbox" checked={chosen.includes(s.id)} disabled={!chosen.includes(s.id) && chosen.length >= MAX_STOPS} onChange={() => toggle(s.id)} />
          <span><strong>{placeName(s.localityId, lang)}</strong><small>{kind === 'bin' ? t('binFull', { n: bins.find((b) => b.id === s.id).fill }) : `${t(s.category)}, ${t(complaints.find((c) => c.id === s.id).severity)}`}</small></span>
        </label>
      ))}
    </fieldset>
  )

  const started = state === 'driving' || state === 'paused'
  const total = plan && plan.length / 1000
  const minutes = plan && minutesFor(total, plan.stops.length)
  const editing = choosing || (!plan && !busy)
  const waiting = plan?.stops.filter((s) => s.kind === 'report' && complaints.some((c) => c.id === s.id && c.history.at(-1).status === 'progress')).length
  const change = round.change

  return (
    <div className="route-page">
      <section className="route-panel">
        {editing ? (
          <form onSubmit={async (e) => { e.preventDefault(); if (await planIt(chosen, round.urgentFirst)) setChoosing(false) }}>
            <h1>{t('roundEmpty')}</h1>
            <p className="quiet" role="status">{t('roundChosen', { n: chosen.length, max: MAX_STOPS })}</p>
            {problem && <p className="error" role="alert">{t(problem)}</p>}
            <button className="button dark" disabled={!chosen.length || busy}>{t(busy ? 'roundPlanning' : 'binsPlan')}</button>
            {group('report', t('roundReports'))}
            {group('bin', t('roundBins'))}
          </form>
        ) : !plan ? <p role="status">{t('roundPlanning')}</p> : (
          <>
            {state === 'finished' ? (
              <div className="finished" role="status">
                <h1>{t('roundDone')}</h1>
                <p>{t('roundDoneText', { n: waiting })}</p>
                <div className="actions">
                  {waiting > 0 && <a className="button bright" href="#team-reports-progress">{t('roundConfirm')}</a>}
                  <button className="button ghost" onClick={() => { clearRound(); setChosen(suggestedStops(complaints, bins)); setChoosing(true) }}>{t('roundAgain')}</button>
                </div>
              </div>
            ) : (
              <>
                <h1>{change || plan.reportedKm - plan.km < 0.1 ? t('roundTitleSame', { km: km(total) }) : t('roundTitle', { km: km(plan.km), reported: km(plan.reportedKm) })}</h1>
                <div className="actions">
                  {state === 'driving'
                    ? <button className="button dark" onClick={pause}><Icon name="pause" />{t('roundPause')}</button>
                    : <button className="button dark" onClick={() => attempt(() => { drive(); return true })}><Icon name="play" />{t(started ? 'roundGo' : 'roundStart')}</button>}
                  {started
                    ? <button className="button plain" onClick={() => setSpeed(round.speed === 1 ? 4 : 1)}>{t(round.speed === 1 ? 'roundFast' : 'roundNormal')}</button>
                    : <button className="button plain" onClick={() => setChoosing(true)}>{t('roundChange')}</button>}
                </div>
                {!started && (
                  <label className="urgent-first">
                    <input type="checkbox" checked={round.urgentFirst} disabled={busy} onChange={(e) => planIt(plan.stops.map((s) => s.id), e.target.checked)} />{t('roundUrgent')}
                  </label>
                )}
              </>
            )}

            {started && (
              <div className="events">
                <h2>{t('roundEvents')}</h2>
                <div className="actions">
                  <button className="button plain" disabled={busy} onClick={() => attempt(newUrgentStop, 'roundNoChange')}><Icon name="siren" />{t('roundNewStop')}</button>
                  <button className="button plain" disabled={busy} onClick={() => attempt(blockRoadAhead, 'roundNoChange')}><Icon name="blocked" />{t('roundBlock')}</button>
                </div>
              </div>
            )}
            {change && state !== 'finished' && (
              <p className="changed" role="status" key={`${change.to}${change.from}`}>
                {t(change.kind === 'road' ? 'roundChangeRoad' : 'roundChangeStop', { from: km(change.from), to: km(change.to), place: change.localityId && placeName(change.localityId, lang) })}
              </p>
            )}
            {problem && <p className="error" role="alert">{t(problem)}</p>}

            <p className="quiet">{t('stopKey')}</p>
            <ol className="stop-list">
              {plan.stops.map((s, i) => (
                <li key={s.id} className={done.includes(s.id) ? 'visited' : undefined}>
                  <span className={`stop-spot ${s.kind}${s.urgent ? ' urgent' : ''}`}>{done.includes(s.id) ? <Icon name="check" /> : i + 1}</span>
                  <span><strong>{placeName(s.localityId, lang)}</strong><small>{t(s.kind === 'bin' ? 'bin' : s.category)}, {s.id}</small></span>
                  <span className="quiet">{done.includes(s.id) ? t('stopDone') : `${km(s.at / 1000)} km`}</span>
                </li>
              ))}
            </ol>

            {!change && state !== 'finished' && (
              <div className="why">
                <h2>{t('roundWhy')}</h2>
                <ul>
                  <li>{round.urgentFirst ? t('roundWhyUrgent') : t('roundWhyOrders', { orders: new Intl.NumberFormat('en-IN').format(ordersFor(plan.stops.length)), n: plan.stops.length })}</li>
                  {plan.reportedKm - plan.km >= 0.1 && <li>{t('roundWhySaved', { reported: km(plan.reportedKm), saved: km(plan.reportedKm - plan.km), percent: Math.round((1 - plan.km / plan.reportedKm) * 100) })}</li>}
                  <li>{t('roundWhyStreets')}</li>
                  <li>{t('roundTime', { time: t('hoursMinutes', { h: Math.floor(minutes / 60), m: minutes % 60 }), speed: SPEED_KMH, stop: MINUTES_PER_STOP })}</li>
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      <section className="route-map">
        {view === 'streets'
          ? <RouteMap plan={plan} change={change} done={done} progress={getProgress} />
          : <City3D complaints={complaints} bins={bins} plan={plan} progress={getProgress} selectedId={null} onPick={() => {}} view={VIEW} fallback={<RouteMap plan={plan} change={change} done={done} progress={getProgress} />} />}
        <Switch label={t('roundView')} value={view} onChange={setView} options={[['streets', t('viewStreets')], ['city', t('viewCity')]]} />
        <p className="demo-label">{t('roundSim')}</p>
      </section>
    </div>
  )
}
