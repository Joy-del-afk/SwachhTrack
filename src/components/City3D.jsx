import { useEffect, useRef, useState } from 'react'
import { LOCALITIES } from '../data.js'
import { useText } from '../i18n.js'
import { loadNetwork } from '../round.js'
import { Icon } from './Icon.jsx'

// Names that are far enough apart to read.
const NAMED = ['adhartal', 'dhanvantri', 'gwarighat', 'sadar', 'vijaynagar', 'wright', 'ghamapur', 'shaktinagar']

/**
 * The 3D model of Jabalpur. The 3D code is large, so it loads only when this appears.
 * `progress()` returns the truck's position in metres. `fallback` is shown if the browser has no 3D graphics.
 */
export function City3D({ complaints, bins, plan, progress, selectedId, onPick, view, fallback }) {
  const { lang, t } = useText()
  const box = useRef(null)
  const labels = useRef(null)
  const [city, setCity] = useState(null)
  const [failed, setFailed] = useState(false)
  const latest = useRef({})
  latest.current = { onPick, progress }

  useEffect(() => {
    let made
    let gone = false
    Promise.all([import('../city3d/scene.js'), loadNetwork()])
      .then(([{ startCity }, net]) => {
        if (gone) return
        made = startCity(box.current, labels.current, net, {
          view,
          onPick: (id) => latest.current.onPick(id),
          progress: (now) => latest.current.progress(now),
        })
        setCity(made)
      })
      .catch((error) => {
        console.error('The 3D model could not start.', error)
        if (!gone) setFailed(true)
      })
    return () => {
      gone = true
      made?.stop()
    }
  }, [])

  useEffect(() => {
    const name = (id) => LOCALITIES.find((l) => l.id === id)[lang]
    city?.update({
      complaints, bins, plan, selectedId,
      places: LOCALITIES.filter((l) => NAMED.includes(l.id)).map((l) => ({ ...l, name: l[lang] })),
      texts: { depot: t('depot'), bin: (b) => `${t('bin')} ${b.id}, ${name(b.localityId)}, ${b.fill}%` },
    })
  }, [city, complaints, bins, plan, selectedId, lang])

  if (failed) return <div className="city">{fallback}<p className="no-3d" role="status">{t('cityFailed')}</p></div>
  return (
    <div className="city" role="region" aria-label={t('cityLabel')}>
      <div ref={box} className="city-canvas" />
      <div ref={labels} className="city-labels" />
      {!city && <p className="city-wait" role="status">{t('cityLoading')}</p>}
      {city && (
        <div className="city-zoom">
          <button onClick={() => city.zoom(0.8)} aria-label={t('zoomIn')}><Icon name="plus" /></button>
          <button onClick={() => city.zoom(1.25)} aria-label={t('zoomOut')}><Icon name="minus" /></button>
        </div>
      )}
    </div>
  )
}
