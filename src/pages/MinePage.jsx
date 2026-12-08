import { useState } from 'react'
import { proofOf, statusOf, wasReopened } from '../complaints.js'
import { Icon } from '../components/Icon.jsx'
import { STATUSES } from '../data.js'
import { useText } from '../i18n.js'
import { answerPickup, useComplaints } from '../store.js'
import { whereOf } from './picked.jsx'

/** Shown when the crew says the work is done: the citizen has the last word. */
function PickupCheck({ report }) {
  const { t } = useText()
  const [failed, setFailed] = useState(false)
  const proof = proofOf(report)
  const answer = (isClean) => {
    try {
      answerPickup(report.id, isClean)
    } catch {
      setFailed(true)
    }
  }
  return (
    <div className="pickup">
      {proof?.photo && <img src={proof.photo} alt={t('proofAlt')} />}
      <div>
        <h3>{t('proofTitle')}</h3>
        {proof?.note && <p>{proof.note}</p>}
        {report.confirmed ? (
          <p className="confirmed"><Icon name="check" />{t('checked')}</p>
        ) : (
          <>
            <p>{t('checkAsk')}</p>
            <div className="actions">
              <button className="button dark" onClick={() => answer(true)}>{t('checkYes')}</button>
              <button className="button plain" onClick={() => answer(false)}>{t('checkNo')}</button>
            </div>
          </>
        )}
        {failed && <p className="error" role="alert">{t('errSave')}</p>}
      </div>
    </div>
  )
}

export default function MinePage({ detail: sentId }) {
  const { lang, t, date } = useText()
  const mine = useComplaints().filter((c) => c.mine)

  return (
    <main className="page narrow">
      <div className="page-head">
        <h1>{t('mineTitle')}</h1>
        <a className="button dark" href="#report">{t('report')}</a>
      </div>
      {mine.some((c) => c.id === sentId) && (
        <p className="success" role="status"><Icon name="check" /><span>{t('sent')} <strong>{sentId}</strong></span></p>
      )}
      {mine.length === 0 && <p className="empty">{t('mineEmpty')}</p>}
      {mine.map((c) => {
        // Only the steps since the report was last opened count.
        const steps = c.history.slice(c.history.findLastIndex((h) => h.status === 'pending'))
        return (
          <article key={c.id} className="my-report">
            <div className="about">
              <h2>{t(c.category)}</h2>
              <p>{c.description[lang]}</p>
              <p className="quiet">{whereOf(c, lang)}</p>
              <p className="quiet">{c.id}, {t(c.simulated ? 'simulatedOne' : 'yours')}</p>
              {wasReopened(c) && <p className="tag pending">{t('reopened')}</p>}
              <a href={`#map-${c.id}`}>{t('seeOnMap')}</a>
            </div>
            {c.photo && <img src={c.photo} alt={t('photoAlt')} />}
            <ol className="steps">
              {/* A report can go straight to resolved. Then "in progress" is left out. */}
              {STATUSES.filter((s) => statusOf(c) !== 'resolved' || steps.some((h) => h.status === s)).map((s) => {
                const step = steps.findLast((h) => h.status === s)
                return (
                  <li key={s} className={step ? s : 'waiting'} aria-current={statusOf(c) === s ? 'step' : undefined}>
                    <strong>{t(s)}</strong>
                    <span>{step ? date(step.at) : t('notYet')}</span>
                  </li>
                )
              })}
            </ol>
            {statusOf(c) === 'resolved' && <PickupCheck report={c} />}
          </article>
        )
      })}
    </main>
  )
}
