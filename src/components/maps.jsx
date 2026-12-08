import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { binLevel } from '../city.js'
import { statusOf } from '../complaints.js'
import { BOUNDS, DEPOT, LOCALITIES } from '../data.js'
import { useText } from '../i18n.js'
import { loadNetwork } from '../round.js'
import { pointAt } from '../routing.js'
import { icons } from './Icon.jsx'
import { heatLayer } from './heat.js'

const cityBounds = L.latLngBounds([BOUNDS.south, BOUNDS.west], [BOUNDS.north, BOUNDS.east])
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Draws the streets that are stored inside the app, for when the internet map does not load. */
async function drawSavedStreets(map, lang) {
  const net = await loadNetwork()
  const { geo } = net
  const pair = (list, from = 0) => {
    const points = []
    for (let i = from; i < list.length; i += 2) points.push(net.toLatLng(list[i], list[i + 1]))
    return points
  }
  const pane = map.createPane('saved')
  pane.style.zIndex = 190
  const renderer = L.canvas({ pane: 'saved', padding: 0.4 })
  const style = (color, weight) => ({ renderer, pane: 'saved', interactive: false, color, weight, smoothFactor: 1.4 })
  L.polygon(geo.parks.map((p) => [pair(p)]), { ...style('#cfe6d1', 0), fillOpacity: 1 }).addTo(map)
  L.polygon(geo.water.map((p) => [pair(p)]), { ...style('#b5dbe3', 0), fillOpacity: 1 }).addTo(map)
  const { nodes, edges } = geo
  const line = (e) => [net.toLatLng(nodes[2 * e[0]], nodes[2 * e[0] + 1]), ...pair(e, 5), net.toLatLng(nodes[2 * e[1]], nodes[2 * e[1] + 1])]
  const looks = [['#f4cf8d', 5], ['#f8dfae', 4], ['#ffffff', 3.5], ['#ffffff', 2], ['#ffffff', 1.3]]
  for (let kind = 4; kind >= 0; kind--) {
    const lines = edges.filter((e) => e[2] === kind).map(line)
    if (kind < 3) L.polyline(lines, style('#c7cfc9', looks[kind][1] + 2)).addTo(map)
    L.polyline(lines, style(...looks[kind])).addTo(map)
  }
  L.polyline(geo.rail.map((r) => pair(r)), { ...style('#8b9991', 2), dashArray: '6 5' }).addTo(map)
  for (const place of LOCALITIES) {
    L.marker([place.lat, place.lng], { pane: 'saved', interactive: false, keyboard: false, icon: L.divIcon({ className: 'saved-name', iconSize: [140, 20], html: `<span>${place[lang]}</span>` }) }).addTo(map)
  }
}

/** Starts a Leaflet map with free OpenStreetMap streets inside a div. */
function useLeaflet(zoom) {
  const { lang } = useText()
  const box = useRef(null)
  const [map, setMap] = useState(null)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const made = L.map(box.current, { center: [23.16, 79.929], zoom, minZoom: 11, zoomSnap: 0.5, maxBounds: cityBounds.pad(0.3) })
    // shortcut: OpenStreetMap's public tiles suit a demo, use a tile provider before real public traffic.
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
    let loaded = false
    let fellBack = false
    tiles.on('tileload', () => { loaded = true })
    tiles.on('tileerror', () => {
      if (loaded || fellBack) return
      fellBack = true
      setOffline(true)
      drawSavedStreets(made, lang).catch(() => {}) // The markers still work on an empty background.
    })
    tiles.addTo(made)
    const resize = new ResizeObserver(() => made.invalidateSize())
    resize.observe(box.current)
    setMap(made)
    return () => {
      resize.disconnect()
      made._animatingZoom = false // Leaflet would otherwise finish a running zoom on a map that is gone.
      made.remove()
    }
  }, [])

  return { box, map, offline }
}

/** Centres the map on a point. `lift` moves the point up by that many pixels, clear of anything below it. */
const move = (map, point, zoom, lift = 0) =>
  map.setView(map.unproject(map.project(point, zoom).add([0, lift]), zoom), zoom, { animate: !calm() })

const onEnter = (marker, run) => marker.on('click', run).on('keypress', (e) => e.originalEvent.key === 'Enter' && run())

const binMarker = (bin, title, selected) =>
  L.marker([bin.lat, bin.lng], {
    title,
    zIndexOffset: selected ? 1000 : bin.fill,
    icon: L.divIcon({
      className: `bin-spot level-${binLevel(bin.fill)}${selected ? ' selected' : ''}`,
      iconSize: [46, 46],
      html: `<span class="bin-level" style="height:${bin.fill}%"></span><b>${bin.fill}%</b>`,
    }),
  })

/** `layer` is 'reports', 'heat' or 'bins'. */
export function HotspotMap({ layer, complaints, bins, selectedId, onSelect }) {
  const { lang, t } = useText()
  const { box, map, offline } = useLeaflet(13)

  useEffect(() => {
    if (!map) return
    const group = L.layerGroup().addTo(map)
    const name = (id) => LOCALITIES.find((l) => l.id === id)[lang]
    if (layer === 'heat') heatLayer(complaints).addTo(group)
    if (layer === 'bins') {
      for (const b of bins) onEnter(binMarker(b, `${t('bin')} ${b.id}, ${name(b.localityId)}, ${t('binFull', { n: b.fill })}`, b.id === selectedId), () => onSelect(b.id)).addTo(group)
    }
    if (layer === 'reports') {
      for (const c of complaints) {
        const status = statusOf(c)
        const size = { low: 30, medium: 38, high: 46 }[c.severity]
        onEnter(L.marker([c.lat, c.lng], {
          title: `${t(c.category)}, ${name(c.localityId)}. ${t(status)}. ${t('severity')}: ${t(c.severity)}`,
          zIndexOffset: c.id === selectedId ? 2000 : status === 'resolved' ? 0 : 1000,
          icon: L.divIcon({ className: `spot ${status}${c.id === selectedId ? ' selected' : ''}`, iconSize: [size, size], html: icons[c.category] }),
        }), () => onSelect(c.id)).addTo(group)
      }
    }
    return () => group.remove()
  }, [map, layer, complaints, bins, selectedId, lang])

  useEffect(() => {
    const selected = [...complaints, ...bins].find((c) => c.id === selectedId)
    if (!map || !selected) return
    const { x: width, y: height } = map.getSize()
    // On a phone the details card fills the lower part of the map.
    move(map, [selected.lat, selected.lng], Math.max(map.getZoom(), 14), width < 600 ? height * 0.27 : 0)
  }, [map, selectedId])

  return (
    <>
      <div ref={box} className="leaflet" role="region" aria-label={t('mapLabel')} />
      {offline && <p className="map-offline" role="status">{t('mapOffline')}</p>}
    </>
  )
}

/** The planned round with numbered stops and the simulated truck. */
export function RouteMap({ plan, change, done, progress }) {
  const { lang, t } = useText()
  const { box, map, offline } = useLeaflet(12)
  const read = useRef(progress)
  read.current = progress

  useEffect(() => {
    if (!map || !plan) return
    let stopped = false
    const group = L.layerGroup().addTo(map)
    loadNetwork().then((net) => {
      if (stopped) return
      const line = plan.points.map(([x, y]) => net.toLatLng(x, y))
      const quiet = { interactive: false }
      L.polyline(line, { ...quiet, color: '#fff', weight: 10 }).addTo(group)
      const way = L.polyline(line, { ...quiet, color: '#067a55', weight: 6 }).addTo(group)
      const driven = L.polyline([], { ...quiet, color: '#8faea0', weight: 6 }).addTo(group)
      let end = []
      for (const edge of plan.closed) {
        const [a, b, , , , ...bends] = net.geo.edges[edge]
        const { nodes } = net.geo
        const points = [net.toLatLng(nodes[2 * a], nodes[2 * a + 1])]
        for (let i = 0; i < bends.length; i += 2) points.push(net.toLatLng(bends[i], bends[i + 1]))
        points.push(net.toLatLng(nodes[2 * b], nodes[2 * b + 1]))
        L.polyline(points, { ...quiet, color: '#b42318', weight: 7, dashArray: '2 10' }).addTo(group)
        // One sign for each closed stretch, not for every piece of it.
        const sameStretch = end.includes(a) || end.includes(b)
        end = [a, b]
        if (!sameStretch) L.marker(points[points.length >> 1], { ...quiet, zIndexOffset: 4000, icon: L.divIcon({ className: 'road-closed', iconSize: [30, 30], html: icons.blocked }) }).addTo(group)
      }
      L.marker(DEPOT, { title: t('depot'), icon: L.divIcon({ className: 'depot-spot', iconSize: [38, 38], html: icons.truck }) }).addTo(group)
      const truck = L.marker(DEPOT, { ...quiet, zIndexOffset: 3000, icon: L.divIcon({ className: 'truck-spot', iconSize: [44, 44], html: icons.truck }) }).addTo(group)
      const room = { paddingTopLeft: [36, 60], paddingBottomRight: [36, 100], animate: false }
      if (change?.kind === 'road') {
        // Move close enough to see the closed road and the way around it.
        const places = change.edges.flatMap((e) => net.geo.edges[e].slice(0, 2)).map((n) => net.toLatLng(net.geo.nodes[2 * n], net.geo.nodes[2 * n + 1]))
        const p = pointAt(plan, read.current())
        map.fitBounds(L.latLngBounds([...places, net.toLatLng(p.x, p.y)]).pad(0.35), { ...room, maxZoom: 15 })
      } else map.fitBounds(way.getBounds(), room)
      let last = -1
      const frame = () => {
        if (stopped) return
        requestAnimationFrame(frame)
        const metres = read.current()
        if (metres === last) return
        last = metres
        const p = pointAt(plan, metres)
        const here = net.toLatLng(p.x, p.y)
        truck.setLatLng(here)
        const at = plan.along.findIndex((d) => d >= metres)
        driven.setLatLngs([...line.slice(0, Math.max(0, at)), here])
      }
      frame()
    })
    return () => {
      stopped = true
      group.remove()
    }
  }, [map, plan, lang])

  useEffect(() => {
    if (!map || !plan) return
    const group = L.layerGroup().addTo(map)
    plan.stops.forEach((stop, i) => {
      const visited = done.includes(stop.id)
      L.marker([stop.lat, stop.lng], {
        title: `${i + 1}. ${t(stop.kind === 'bin' ? 'bin' : stop.category)}, ${LOCALITIES.find((l) => l.id === stop.localityId)[lang]}${visited ? `. ${t('stopDone')}` : ''}`,
        zIndexOffset: 1000,
        icon: L.divIcon({ className: `stop-spot ${stop.kind}${stop.urgent ? ' urgent' : ''}${visited ? ' visited' : ''}`, iconSize: [34, 34], html: visited ? icons.check : String(i + 1) }),
      }).addTo(group)
    })
    return () => group.remove()
  }, [map, plan, done, lang])

  return (
    <>
      <div ref={box} className="leaflet" role="region" aria-label={t('routeMapLabel')} />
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
