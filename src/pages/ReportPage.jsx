import { useRef, useState } from 'react'
import { insideCity, localityForPin, MAX_DESCRIPTION, validateDraft } from '../complaints.js'
import { Icon } from '../components/Icon.jsx'
import { PinMap } from '../components/maps.jsx'
import { CATEGORIES, LOCALITIES, SEVERITIES } from '../data.js'
import { useText } from '../i18n.js'
import { readPhoto } from '../photo.js'
import { addComplaint } from '../store.js'

const EMPTY = { category: '', localityId: '', pin: null, landmark: '', description: '', severity: '', photo: null }

export default function ReportPage() {
  const { lang, t } = useText()
  const [draft, setDraft] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [locating, setLocating] = useState(false)
  const form = useRef(null)

  const change = (fields) => {
    setDraft((d) => ({ ...d, ...fields }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !(key in fields) && key !== 'form')))
  }
  const setPin = (pin) => {
    setDraft((d) => ({ ...d, pin, localityId: localityForPin(pin, d.localityId) }))
    setErrors(({ localityId, ...rest }) => rest)
  }
  const chooseLocality = (id) => {
    const place = LOCALITIES.find((l) => l.id === id)
    change({ localityId: id, pin: place ? { lat: place.lat, lng: place.lng } : null })
  }

  function useMyLocation() {
    const fail = (key) => {
      setLocating(false)
      setErrors((e) => ({ ...e, localityId: key }))
    }
    if (!navigator.geolocation) return fail('errGps')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const pin = { lat: coords.latitude, lng: coords.longitude }
        if (!insideCity(pin)) return fail('errGpsOutside')
        setLocating(false)
        setPin(pin)
      },
      () => fail('errGps'),
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  async function choosePhoto(event) {
    const file = event.target.files[0]
    event.target.value = '' // lets the same file be chosen again
    if (!file) return
    try {
      change({ photo: await readPhoto(file) })
    } catch (error) {
      setErrors((e) => ({ ...e, photo: error.message }))
    }
  }

  function submit(event) {
    event.preventDefault()
    const found = validateDraft(draft)
    if (Object.keys(found).length) {
      setErrors({ ...found, form: 'fixErrors' })
      // Wait for the messages to appear, then move to the first field that needs fixing.
      requestAnimationFrame(() => form.current.querySelector('[aria-invalid=true], .invalid input')?.focus())
      return
    }
    try {
      location.hash = `/mine/${addComplaint(draft).id}`
    } catch {
      setErrors({ form: 'errStorage' })
    }
  }

  const errorText = (field) => errors[field] && <p className="error" id={`${field}-error`}>{t(errors[field])}</p>
  const errorProps = (field) => ({ 'aria-invalid': !!errors[field], 'aria-describedby': errors[field] ? `${field}-error` : undefined })
  const choices = (field, options, withIcons) => (
    <fieldset className={errors[field] ? 'invalid' : undefined} aria-describedby={errors[field] ? `${field}-error` : undefined}>
      <legend>{t(withIcons ? 'qCategory' : 'qSeverity')}</legend>
      <div className={`choices ${field}`}>
        {options.map((option) => (
          <label key={option}>
            <input type="radio" name={field} checked={draft[field] === option} onChange={() => change({ [field]: option })} />
            {withIcons && <Icon name={option} />}
            {t(option)}
          </label>
        ))}
      </div>
      {errorText(field)}
    </fieldset>
  )

  return (
    <main className="report-page">
      <form ref={form} onSubmit={submit} noValidate>
        <div className="intro">
          <h1>{t('report')}</h1>
          <p className="quiet">{t('formIntro')}</p>
          {errors.form && <p className="error banner" role="alert">{t(errors.form)}</p>}
        </div>

        <div className="place">
          <div className="field">
            <label htmlFor="locality">{t('qLocality')}</label>
            <div className="locality-row">
              <select id="locality" value={draft.localityId} onChange={(e) => chooseLocality(e.target.value)} {...errorProps('localityId')}>
                <option value="">{t('chooseLocality')}</option>
                {LOCALITIES.map((l) => <option key={l.id} value={l.id}>{l[lang]}</option>)}
              </select>
              <button type="button" className="button plain" onClick={useMyLocation} disabled={locating}>
                <Icon name="locate" />{t(locating ? 'locating' : 'useLocation')}
              </button>
            </div>
            {errorText('localityId')}
          </div>
          <PinMap pin={draft.pin} onPin={setPin} />
          <p className="quiet">{t('pinHint')}</p>
          <div className="field">
            <label htmlFor="landmark">{t('qLandmark')}</label>
            <input id="landmark" maxLength={100} placeholder={t('landmarkEg')} value={draft.landmark} onChange={(e) => change({ landmark: e.target.value })} {...errorProps('landmark')} />
            {errorText('landmark')}
          </div>
        </div>

        <div className="problem">
          {choices('category', CATEGORIES, true)}
          <div className="field">
            <label htmlFor="description">{t('qDescription')}</label>
            <textarea id="description" rows={4} maxLength={MAX_DESCRIPTION} value={draft.description} onChange={(e) => change({ description: e.target.value })} {...errorProps('description')} />
            {errorText('description')}
          </div>
          {choices('severity', SEVERITIES, false)}
          <div className="field">
            <span className="label">{t('qPhoto')}</span>
            {draft.photo ? (
              <div className="photo">
                <img src={draft.photo} alt="" />
                <button type="button" className="button plain" onClick={() => change({ photo: null })}>{t('removePhoto')}</button>
              </div>
            ) : (
              <label className="button plain file">
                <Icon name="camera" />{t('addPhoto')}
                <input type="file" accept="image/*" onChange={choosePhoto} />
              </label>
            )}
            <p className="quiet">{t('photoPrivacy')}</p>
            {errorText('photo')}
          </div>
          <button className="button dark">{t('send')}</button>
          <p className="quiet">{t('sendNote')}</p>
        </div>
      </form>
    </main>
  )
}
