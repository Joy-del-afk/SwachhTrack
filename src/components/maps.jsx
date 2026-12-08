import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { statusOf } from '../complaints.js'
import { BOUNDS, LOCALITIES } from '../data.js'
import { useText } from '../i18n.js'
import { icons } from './Icon.jsx'

const cityBounds = L.latLngBounds([BOUNDS.south, BOUNDS.west], [BOUNDS.north, BOUNDS.east])

/** Starts a Leaflet map with free OpenStreetMap streets inside a div. */
function useLeaflet(zoom) {
  const box = useRef(null)
  const [map, setMap] = useState(null)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const made = L.map(box.current, { center: [23.16, 79.929], zoom, minZoom: 11, maxBounds: cityBounds.pad(0.3) })
    // shortcut: OpenStreetMap's public tiles suit a demo, use a tile provider before real public traffic.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
      .on('tileerror', () => setOffline(true))
      .on('tileload', () => setOffline(false))
      .addTo(made)
    const resize = new ResizeObserver(() => made.invalidateSize())
    resize.observe(box.current)
    setMap(made)
    return () => {
      resize.disconnect()
      made.remove()
    }
  }, [])

  return { box, map, offline }
}

/** Centres the map on a point. `lift` moves the point up by that many pixels, clear of anything below it. */
const move = (map, point, zoom, lift = 0) =>
  map.setView(map.unproject(map.project(point, zoom).add([0, lift]), zoom), zoom, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches })

export function HotspotMap({ complaints, selected, onSelect }) {
  const { lang, t } = useText()
  const { box, map, offline } = useLeaflet(13)

  useEffect(() => {
    if (!map) return
    const layer = L.layerGroup().addTo(map)
    for (const c of complaints) {
      const status = statusOf(c)
      const size = { low: 30, medium: 38, high: 46 }[c.severity]
      const place = LOCALITIES.find((l) => l.id === c.localityId)
      L.marker([c.lat, c.lng], {
        title: `${t(c.category)}, ${place[lang]}. ${t(status)}. ${t('severity')}: ${t(c.severity)}`,
        zIndexOffset: c.id === selected?.id ? 1000 : 0,
        icon: L.divIcon({
          className: `spot ${status}${c.id === selected?.id ? ' selected' : ''}`,
          iconSize: [size, size],
          html: icons[c.category],
        }),
      })
        .on('click', () => onSelect(c.id))
        .on('keypress', (e) => e.originalEvent.key === 'Enter' && onSelect(c.id))
        .addTo(layer)
    }
    return () => layer.remove()
  }, [map, complaints, selected?.id, lang])

  useEffect(() => {
    if (!map || !selected) return
    const { x: width, y: height } = map.getSize()
    // On a phone the details card fills the lower part of the map.
    move(map, [selected.lat, selected.lng], Math.max(map.getZoom(), 14), width < 600 ? height * 0.27 : 0)
  }, [map, selected?.id])

  return (
    <>
      <div ref={box} className="leaflet" role="region" aria-label={t('mapLabel')} />
      {offline && <p className="map-offline" role="status">{t('mapOffline')}</p>}
    </>
  )
}

/** Map with one pin the person can move. `pin` is null until a place is chosen. */
export function PinMap({ pin, onPin }) {
  const { t } = useText()
  const { box, map, offline } = useLeaflet(12)
  const report = useRef(onPin)
  report.current = onPin

  useEffect(() => {
    map?.on('click', (e) => report.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
  }, [map])

  useEffect(() => {
    if (!map || !pin) return
    const marker = L.marker([pin.lat, pin.lng], {
      draggable: true,
      title: t('pin'),
      icon: L.divIcon({ className: 'pin', iconSize: [34, 34] }),
    })
      .on('dragend', () => {
        const { lat, lng } = marker.getLatLng()
        report.current({ lat, lng })
      })
      .addTo(map)
    move(map, [pin.lat, pin.lng], Math.max(map.getZoom(), 15))
    return () => marker.remove()
  }, [map, pin])

  return (
    <div className="pin-map">
      <div ref={box} className="leaflet" role="region" aria-label={t('pinMapLabel')} />
      {offline && <p className="map-offline" role="status">{t('mapOffline')}</p>}
    </div>
  )
}
