import { useState } from 'react'
import { binLevel, hoursLeft, NEARLY_FULL } from '../city.js'
import { Icon } from '../components/Icon.jsx'
import { BinPicture, placeName } from '../components/ui.jsx'
import { useText } from '../i18n.js'
import { clearRound, getRound } from '../round.js'
import { letHoursPass, useBins } from '../store.js'

export default function TeamBins() {
  const { lang, t } = useText()
  const bins = useBins().toSorted((a, b) => b.fill - a.fill)
  const [failed, setFailed] = useState(false)
  const full = bins.filter((b) => b.fill >= NEARLY_FULL).length
  const wait = () => {
    try {
      letHoursPass(3)
      // A plan that has not started yet is out of date now.
      if (getRound().state === 'planned') clearRound()
    } catch {
      setFailed(true)
    }
  }
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{full ? t('binsHead', { n: full }) : t('binsHeadNone')}</h1>
          <p className="quiet">{t('binsNote')}</p>
        </div>
        <div className="actions">
          <button className="button plain" onClick={wait}><Icon name="clock" />{t('binsWait')}</button>
          <a className="button dark" href="#team-route"><Icon name="route" />{t('binsPlan')}</a>
        </div>
      </div>
      {failed && <p className="error" role="alert">{t('errSave')}</p>}
      <ul className="bin-grid">
        {bins.map((b) => (
          <li key={b.id}>
            <a href={`#map-${b.id}`}>
              <BinPicture fill={b.fill} />
              <span>
                <strong className={`level-text level-${binLevel(b.fill)}`}>{t('binFull', { n: b.fill })}</strong>
                <span>{placeName(b.localityId, lang)}</span>
                <small>{b.id}, {t('binsRate', { n: b.rate })}</small>
                <small>{b.fill >= 100 ? t('binFullNow') : t('binHours', { n: hoursLeft(b) })}</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
