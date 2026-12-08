import { statusOf } from '../complaints.js'
import { Icon } from '../components/Icon.jsx'
import { LOCALITIES, STATUSES } from '../data.js'
import { useText } from '../i18n.js'
import { useComplaints } from '../store.js'

export default function MinePage({ sentId }) {
  const { lang, t, date } = useText()
  const mine = useComplaints().filter((c) => c.mine)

  return (
    <main className="mine-page">
      <div className="mine-head">
        <h1>{t('mineTitle')}</h1>
        <a className="button dark" href="#/report">{t('report')}</a>
      </div>
      {mine.some((c) => c.id === sentId) && (
        <p className="success" role="status"><Icon name="check" /><span>{t('sent')} <strong>{sentId}</strong></span></p>
      )}
      {mine.length === 0 && <p className="empty">{t('mineEmpty')}</p>}
      {mine.map((c) => (
        <article key={c.id} className="my-report">
          <div className="about">
            <h2>{t(c.category)}</h2>
            <p>{c.description[lang]}</p>
            <p className="quiet">{c.landmark[lang]}, {LOCALITIES.find((l) => l.id === c.localityId)[lang]}</p>
            <p className="quiet">{c.id}, {t(c.simulated ? 'simulatedOne' : 'yours')}</p>
            <a href={`#/map/${c.id}`}>{t('seeOnMap')}</a>
          </div>
          {c.photo && <img src={c.photo} alt={t('photoAlt')} />}
          <ol className="steps">
            {STATUSES.map((s) => {
              const step = c.history.findLast((h) => h.status === s)
              return (
                <li key={s} className={step ? s : 'waiting'} aria-current={statusOf(c) === s ? 'step' : undefined}>
                  <strong>{t(s)}</strong>
                  <span>{step ? date(step.at) : t('notYet')}</span>
                </li>
              )
            })}
          </ol>
        </article>
      ))}
    </main>
  )
}
