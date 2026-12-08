// The small cards that open when a report or a bin is chosen on a map or in the 3D model.
import { binLevel, hoursLeft } from '../city.js'
import { proofOf, statusOf, wasReopened } from '../complaints.js'
import { Icon } from '../components/Icon.jsx'
import { BinPicture, placeName } from '../components/ui.jsx'
import { useText } from '../i18n.js'

export const whereOf = (c, lang) => [c.landmark?.[lang], placeName(c.localityId, lang)].filter(Boolean).join(', ')

export function PickedReport({ report, onClose, link }) {
  const { lang, t, date } = useText()
  const proof = proofOf(report)
  return (
    <article className="details" aria-live="polite">
      <button className="close" onClick={onClose} aria-label={t('close')}><Icon name="x" /></button>
      <span className={`tag ${statusOf(report)}`}>{t(statusOf(report))}</span>
      <h2>{t(report.category)}</h2>
      <p>{report.description[lang]}</p>
      {report.photo && <img src={report.photo} alt={t('photoAlt')} />}
      {proof && <p><strong>{t('proofTitle')}</strong>{proof.note && <><br />{proof.note}</>}</p>}
      {proof?.photo && <img src={proof.photo} alt={t('proofAlt')} />}
      <p className="quiet">
        {whereOf(report, lang)}<br />
        {t('severity')}: {t(report.severity)}<br />
        {report.id}, {date(report.history[0].at)}<br />
        {wasReopened(report) && <>{t('reopened')}<br /></>}
        {t(report.simulated ? 'simulatedOne' : 'yours')}
      </p>
      {link && <a href={`#map-${report.id}`}>{t('seeOnMap')}</a>}
    </article>
  )
}

export function PickedBin({ bin, onClose }) {
  const { lang, t } = useText()
  return (
    <article className="details bin-details" aria-live="polite">
      <button className="close" onClick={onClose} aria-label={t('close')}><Icon name="x" /></button>
      <BinPicture fill={bin.fill} />
      <div>
        <h2>{t('binFull', { n: bin.fill })}</h2>
        <p>{placeName(bin.localityId, lang)}, {bin.id}</p>
        <p className={`level-text level-${binLevel(bin.fill)}`}>{bin.fill >= 100 ? t('binFullNow') : t('binHours', { n: hoursLeft(bin) })}</p>
        <p className="small">{t('binsTitle')}</p>
      </div>
    </article>
  )
}
