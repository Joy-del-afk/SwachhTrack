// Small pieces used on several pages.
import { useEffect, useRef, useState } from 'react'
import { binLevel } from '../city.js'
import { LOCALITIES } from '../data.js'
import { useText } from '../i18n.js'
import { readPhoto } from '../photo.js'
import { Icon } from './Icon.jsx'

export const placeName = (id, lang) => LOCALITIES.find((l) => l.id === id)[lang]

/** A window above the page. Escape and the close button both call `onClose`. */
export function Dialog({ title, onClose, children }) {
  const { t } = useText()
  const box = useRef(null)
  useEffect(() => { box.current.showModal() }, [])
  return (
    <dialog ref={box} className="dialog" aria-label={title} onClose={onClose} onClick={(e) => e.target === box.current && box.current.close()}>
      <div className="dialog-body">
        <button className="close" onClick={() => box.current.close()} aria-label={t('close')}><Icon name="x" /></button>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

/** A row of choices where one is on. `options` is a list of [value, text]. */
export const Switch = ({ label, value, options, onChange }) => (
  <div className="switch" role="group" aria-label={label}>
    {options.map(([id, text]) => <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}
  </div>
)

/** Photo button with preview. Calls `onPhoto` with a small image, or null when it is removed. */
export function PhotoPicker({ label, photo, onPhoto }) {
  const { t } = useText()
  const [error, setError] = useState(null)
  async function choose(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    try {
      onPhoto(await readPhoto(file))
      setError(null)
    } catch (problem) {
      setError(problem.message)
    }
  }
  return (
    <div className="field">
      <span className="label">{label}</span>
      {photo ? (
        <div className="photo"><img src={photo} alt="" /><button type="button" className="button plain" onClick={() => onPhoto(null)}>{t('removePhoto')}</button></div>
      ) : (
        <label className="button plain file"><Icon name="camera" />{t('addPhoto')}<input type="file" accept="image/*" aria-label={label} onChange={choose} /></label>
      )}
      {error && <p className="error" role="alert">{t(error)}</p>}
    </div>
  )
}

/** A drawn bin filled to its level. */
export function BinPicture({ fill }) {
  const height = (fill / 100) * 46
  return (
    <svg className={`bin-picture level-${binLevel(fill)}`} viewBox="0 0 56 72" aria-hidden="true">
      <clipPath id="bin-inside"><path d="M9 16h38l-4 48H13z" /></clipPath>
      <path className="bin-shell" d="M9 16h38l-4 48H13z" />
      <rect className="bin-fill" clipPath="url(#bin-inside)" x="6" y={64 - height} width="44" height={height} />
      <path className="bin-line" d="M9 16h38l-4 48H13z" />
      <path className="bin-lid" d={fill >= 80 ? 'M5 13 46 2l1.6 5L6.600 18z' : 'M5 10h46v6H5z'} />
      <circle className="bin-wheel" cx="17" cy="67" r="4" /><circle className="bin-wheel" cx="39" cy="67" r="4" />
    </svg>
  )
}

/** Localities with a bar for their score. */
export function Ranking({ scores, home }) {
  const { lang, t } = useText()
  return (
    <ol className="ranking">
      {scores.map((s) => (
        <li key={s.id} className={s.id === home ? 'mine' : undefined}>
          <span className="rank">{s.rank}</span>
          <span className="place">{placeName(s.id, lang)}</span>
          <span className="bar" aria-hidden="true"><span style={{ width: `${s.score}%` }} /></span>
          <strong aria-label={t('rankScore', { n: s.score })}>{s.score}</strong>
        </li>
      ))}
    </ol>
  )
}
