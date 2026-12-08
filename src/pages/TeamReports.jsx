import { useState } from 'react'
import { isOpen, perDay, usualHours } from '../city.js'
import { proofOf, statusOf, wasReopened } from '../complaints.js'
import { BarsChart, DaysChart } from '../components/charts.jsx'
import { Dialog, PhotoPicker, placeName } from '../components/ui.jsx'
import { CATEGORIES, LOCALITIES, STATUSES } from '../data.js'
import { useText } from '../i18n.js'
import { setStatus, useComplaints } from '../store.js'
import { whereOf } from './picked.jsx'

const SERIOUS = { high: 0, medium: 1, low: 2 }
const NO_FILTERS = { status: '', category: '', localityId: '' }

function ResolveDialog({ report, onClose }) {
  const { t } = useText()
  const [photo, setPhoto] = useState(null)
  const [note, setNote] = useState('')
  const [failed, setFailed] = useState(false)
  const save = (event) => {
    event.preventDefault()
    try {
      setStatus(report.id, 'resolved', { photo, note: note.trim() })
      onClose()
    } catch {
      setFailed(true)
    }
  }
  return (
    <Dialog title={t('resolveTitle', { id: report.id })} onClose={onClose}>
      <form onSubmit={save}>
        <p>{t('resolveText')}</p>
        <PhotoPicker label={t('resolvePhoto')} photo={photo} onPhoto={setPhoto} />
        <div className="field">
          <label htmlFor="pickup-note">{t('resolveNote')}</label>
          <input id="pickup-note" maxLength={140} placeholder={t('resolveNoteEg')} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {failed && <p className="error" role="alert">{t('errSave')}</p>}
        <div className="actions">
          <button className="button dark">{t('resolveDo')}</button>
          <button type="button" className="button plain" onClick={onClose}>{t('cancel')}</button>
        </div>
      </form>
    </Dialog>
  )
}

function DetailsDialog({ report, onClose }) {
  const { lang, t, date } = useText()
  const proof = proofOf(report)
  return (
    <Dialog title={`${t(report.category)}, ${report.id}`} onClose={onClose}>
      <p>{report.description[lang]}</p>
      <p className="quiet">{whereOf(report, lang)}. {t('severity')}: {t(report.severity)}. {t(report.simulated ? 'simulatedOne' : 'yours')}.</p>
      {report.photo && <img src={report.photo} alt={t('photoAlt')} />}
      <h3>{t('historyOf')}</h3>
      <ol className="steps">
        {report.history.map((h) => <li key={h.at} className={h.status}><strong>{t(h.reopened ? 'reopened' : h.status)}</strong><span>{date(h.at)}{h.note && `. ${h.note}`}</span></li>)}
      </ol>
      {proof?.photo && <img src={proof.photo} alt={t('proofAlt')} />}
      <a href={`#map-${report.id}`}>{t('seeOnMap')}</a>
    </Dialog>
  )
}

export default function TeamReports({ start }) {
  const { lang, t, date } = useText()
  const complaints = useComplaints()
  const [filters, setFilters] = useState({ ...NO_FILTERS, status: STATUSES.includes(start) ? start : '' })
  const [resolving, setResolving] = useState(null)
  const [reading, setReading] = useState(null)
  const [failed, setFailed] = useState(false)

  const count = (status) => complaints.filter((c) => statusOf(c) === status).length
  const open = complaints.filter(isOpen)
  const usual = usualHours(complaints)
  const shown = complaints
    .filter((c) => (!filters.status || statusOf(c) === filters.status) && (!filters.category || c.category === filters.category) && (!filters.localityId || c.localityId === filters.localityId))
    .sort((a, b) => isOpen(b) - isOpen(a) || (isOpen(a) ? SERIOUS[a.severity] - SERIOUS[b.severity] : 0) || b.history[0].at - a.history[0].at)

  function change(report, status) {
    if (status === 'resolved') return setResolving(report)
    try {
      setStatus(report.id, status)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  const filter = (field, all, options) => (
    <select aria-label={t(field === 'localityId' ? 'locality' : field)} value={filters[field]} onChange={(e) => setFilters({ ...filters, [field]: e.target.value })}>
      <option value="">{t(all)}</option>
      {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select>
  )

  return (
    <div className="page team-reports">
      <div className="page-head">
        <div>
          <h1>{open.length ? t('teamTitle', { n: open.length }) : t('teamTitleNone')}</h1>
          <p className="quiet">{t('teamNote')}</p>
        </div>
        <dl className="figures">
          {STATUSES.map((s) => <div key={s} className={s}><dt>{t(s)}</dt><dd>{count(s)}</dd></div>)}
          <div><dt>{t('usual')}</dt><dd>{usual === null ? t('notYet') : t('hoursN', { n: Math.round(usual) })}</dd></div>
        </dl>
      </div>

      <div className="charts">
        <DaysChart days={perDay(complaints)} />
        <BarsChart title={t('chartOpen')} rows={CATEGORIES.map((c) => [t(c), open.filter((r) => r.category === c).length]).sort((a, b) => b[1] - a[1])} />
      </div>

      <section>
        <div className="table-filters">
          {filter('status', 'allStatus', STATUSES.map((s) => [s, t(s)]))}
          {filter('category', 'allCategory', CATEGORIES.map((c) => [c, t(c)]))}
          {filter('localityId', 'allLocality', LOCALITIES.map((l) => [l.id, l[lang]]))}
          <p className="quiet" role="status">{t('showing', { n: shown.length, total: complaints.length })}</p>
          {Object.values(filters).some(Boolean) && <button className="text-button" onClick={() => setFilters(NO_FILTERS)}>{t('clearFilters')}</button>}
        </div>
        {failed && <p className="error" role="alert">{t('errSave')}</p>}
        {shown.length === 0 ? <p className="empty">{t('noMatch')}</p> : (
          <table className="reports-table">
            <thead><tr><th>{t('colReport')}</th><th>{t('locality')}</th><th>{t('severity')}</th><th>{t('colSent')}</th><th>{t('status')}</th><th /></tr></thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id}>
                  <td><strong>{t(c.category)}</strong><small>{c.id}{wasReopened(c) && `. ${t('reopened')}`}</small></td>
                  <td>{placeName(c.localityId, lang)}</td>
                  <td><span className={`grade ${c.severity}`}>{t(c.severity)}</span></td>
                  <td>{date(c.history[0].at)}</td>
                  <td>
                    <select className={`status-select ${statusOf(c)}`} aria-label={t('statusOfReport', { id: c.id })} value={statusOf(c)} onChange={(e) => change(c, e.target.value)}>
                      {STATUSES.map((s) => <option key={s} value={s}>{t(s)}</option>)}
                    </select>
                  </td>
                  <td><button className="text-button" aria-label={t('detailsOf', { id: c.id })} onClick={() => setReading(c)}>{t('details')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {resolving && <ResolveDialog report={resolving} onClose={() => setResolving(null)} />}
      {reading && <DetailsDialog report={reading} onClose={() => setReading(null)} />}
    </div>
  )
}
