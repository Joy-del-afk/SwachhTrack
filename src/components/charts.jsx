import { useState } from 'react'
import { useText } from '../i18n.js'

/** Two columns for each day: new and resolved reports. */
export function DaysChart({ days }) {
  const { t, day } = useText()
  const [at, setAt] = useState(null)
  const top = Math.max(4, ...days.flatMap((d) => [d.sent, d.resolved]))
  const step = top > 8 ? 4 : 2
  const limit = Math.ceil(top / step) * step
  const lines = Array.from({ length: limit / step + 1 }, (_, i) => i * step)
  return (
    <figure className="chart">
      <figcaption>
        <h3>{t('chartDays')}</h3>
        <p className="key"><span className="sent">{t('chartSent')}</span><span className="fixed">{t('chartResolved')}</span></p>
      </figcaption>
      <div className="plot" onPointerLeave={() => setAt(null)}>
        {lines.map((n) => <div key={n} className="grid-line" style={{ bottom: `${(n / limit) * 100}%` }}><span>{n}</span></div>)}
        <div className="columns">
          {days.map((d, i) => (
            <div key={d.day} className={`column${i === at ? ' on' : ''}`} onPointerEnter={() => setAt(i)}>
              <span className="sent" style={{ height: `${(d.sent / limit) * 100}%` }} />
              <span className="fixed" style={{ height: `${(d.resolved / limit) * 100}%` }} />
            </div>
          ))}
        </div>
        {at !== null && (
          <p className="tip" style={{ left: `${((at + 0.5) / days.length) * 100}%` }}>
            <strong>{day(days[at].day)}</strong>{t('chartSent')}: {days[at].sent}<br />{t('chartResolved')}: {days[at].resolved}
          </p>
        )}
      </div>
      <p className="axis" aria-hidden="true"><span>{day(days[0].day)}</span><span>{day(days[Math.floor(days.length / 2)].day)}</span><span>{day(days.at(-1).day)}</span></p>
      <details>
        <summary>{t('chartTable')}</summary>
        <table>
          <thead><tr><th>{t('day')}</th><th>{t('chartSent')}</th><th>{t('chartResolved')}</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.day}><td>{day(d.day)}</td><td>{d.sent}</td><td>{d.resolved}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}

/** One bar for each row: [name, number]. */
export function BarsChart({ title, rows }) {
  const top = Math.max(1, ...rows.map(([, n]) => n))
  return (
    <figure className="chart">
      <figcaption><h3>{title}</h3></figcaption>
      <ul className="bars">
        {rows.map(([name, n]) => (
          <li key={name}><span>{name}</span><span className="bar" aria-hidden="true"><span style={{ width: `${(n / top) * 100}%` }} /></span><strong>{n}</strong></li>
        ))}
      </ul>
    </figure>
  )
}
