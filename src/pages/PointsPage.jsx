import { useState } from 'react'
import { cleanliness } from '../city.js'
import { Icon } from '../components/Icon.jsx'
import { placeName, Ranking } from '../components/ui.jsx'
import { LOCALITIES } from '../data.js'
import { ACTIVITIES, doneToday, levelFor, PEOPLE, totalPoints } from '../eco.js'
import { useText } from '../i18n.js'
import { logRecycling, setHome, useBins, useComplaints, useEco } from '../store.js'

export default function PointsPage() {
  const { lang, t, day } = useText()
  const eco = useEco()
  const complaints = useComplaints()
  const bins = useBins()
  const [added, setAdded] = useState(null)
  const [failed, setFailed] = useState(false)

  const points = totalPoints(eco)
  const { level, next } = levelFor(points)
  const people = [...PEOPLE.map((p) => ({ name: p.name[lang === 'hi' ? 1 : 0], points: p.points })), { name: t('you'), points, you: true }].sort((a, b) => b.points - a.points)
  const sortedToday = ACTIVITIES.filter((a) => doneToday(eco, a.id)).length
  const scores = cleanliness(complaints, bins, { home: eco.home, sortedToday }).map((s, i) => ({ ...s, rank: i + 1 }))
  const mine = scores.find((s) => s.id === eco.home)

  const attempt = (run) => {
    try {
      run()
      setFailed(false)
      return true
    } catch {
      setFailed(true)
      return false
    }
  }

  return (
    <main className="page points-page">
      <section className="total">
        <h1>{next ? t('pointsNext', { points, left: next.from - points, level: t(next.id) }) : t('pointsTop', { points, level: t(level.id) })}</h1>
        {next && (
          <div className="meter" role="progressbar" aria-label={t('pointsBar')} aria-valuenow={points} aria-valuemin={level.from} aria-valuemax={next.from}>
            <span style={{ width: `${((points - level.from) / (next.from - level.from)) * 100}%` }} />
          </div>
        )}
        {next && <p className="ends"><span>{t(level.id)}, {level.from}</span><span>{t(next.id)}, {next.from}</span></p>}
      </section>

      <section className="board">
        <h2>{t('boardTitle')}</h2>
        <ol>{people.map((p, i) => <li key={p.name} className={p.you ? 'mine' : undefined}><span>{i + 1}</span><span>{p.name}</span><strong>{p.points}</strong></li>)}</ol>
        <p className="quiet">{t('boardNote')}</p>
      </section>

      <section className="log">
        <h2>{t('logTitle')}</h2>
        <ul>
          {ACTIVITIES.map((a) => {
            const done = doneToday(eco, a.id)
            return (
              <li key={a.id}>
                <span>{t(a.id)}</span>
                <span className="worth">{t('pointsN', { n: a.points })}</span>
                <button className="button plain" disabled={done} aria-label={`${t(done ? 'logged' : 'logButton')}: ${t(a.id)}`} onClick={() => attempt(() => logRecycling(a.id)) && setAdded(a.points)}>
                  {done ? <><Icon name="check" />{t('logged')}</> : t('logButton')}
                </button>
              </li>
            )
          })}
        </ul>
        <p className="added" role="status">{added && t('pointsAdded', { n: added })}</p>
        {failed && <p className="error" role="alert">{t('errSave')}</p>}
        <p className="quiet">{t('pointsNote')}</p>
      </section>

      <section className="history">
        <h2>{t('historyTitle')}</h2>
        <ul>{eco.log.slice(0, 7).map((e) => <li key={`${e.at}${e.activity}`}><span>{t(e.activity)}<small>{day(e.at)}</small></span><strong>+{e.points}</strong></li>)}</ul>
      </section>

      <section className="contest">
        <div>
          <h2>{t('rankTitle')}</h2>
          <label htmlFor="home">{t('rankHome')}</label>
          <select id="home" value={eco.home} onChange={(e) => attempt(() => setHome(e.target.value))}>
            {LOCALITIES.map((l) => <option key={l.id} value={l.id}>{l[lang]}</option>)}
          </select>
          <p className="yours"><strong>{t('rankYours', { place: placeName(mine.id, lang), rank: mine.rank, total: scores.length })}</strong> {mine.open ? t('rankTip', { n: mine.open }) : t('rankTipNone')}</p>
          <details><summary>{t('rankHow')}</summary><p>{t('rankHowText')}</p></details>
        </div>
        <Ranking scores={scores} home={eco.home} />
      </section>
    </main>
  )
}
