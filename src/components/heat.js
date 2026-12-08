import L from 'leaflet'

const DAYS = 14
const WEIGHT = { low: 0.35, medium: 0.6, high: 1 }
const RADIUS_METRES = 780
// Light to dark in one warm colour: more reports, darker.
export const HEAT_COLOURS = ['#fde3b8', '#f9b15c', '#e8702a', '#b93815', '#7a1f0c']

/** 256 colours between the five above, with the faint ones more see-through. */
function ramp() {
  const canvas = new OffscreenCanvas(256, 1)
  const pen = canvas.getContext('2d')
  const gradient = pen.createLinearGradient(0, 0, 256, 0)
  HEAT_COLOURS.forEach((c, i) => gradient.addColorStop(i / (HEAT_COLOURS.length - 1), c))
  pen.fillStyle = gradient
  pen.fillRect(0, 0, 256, 1)
  return pen.getImageData(0, 0, 256, 1).data
}

/** How much each report counts. Open and resolved reports both count, because a hotspot is a place where garbage returns. */
export const recent = (complaints, now = Date.now()) => complaints.filter((c) => now - c.history[0].at < DAYS * 86_400_000)

/** Every report is a soft round spot. Where spots overlap they add up, then the total is turned into a colour. */
export const heatLayer = (complaints) => new (L.Layer.extend({
  onAdd(map) {
    this.canvas = L.DomUtil.create('canvas', 'heat leaflet-zoom-hide')
    map.getPanes().overlayPane.append(this.canvas)
    map.on('moveend zoomend resize', this.draw, this)
    this.draw()
  },
  onRemove(map) {
    this.canvas.remove()
    map.off('moveend zoomend resize', this.draw, this)
  },
  draw() {
    const map = this._map
    const { x: width, y: height } = map.getSize()
    if (!width || !height) return
    L.DomUtil.setPosition(this.canvas, map.containerPointToLayerPoint([0, 0]))
    Object.assign(this.canvas, { width, height })
    const pen = this.canvas.getContext('2d')
    const metresPerPixel = (40075016 * Math.cos((23.16 * Math.PI) / 180)) / 2 ** (map.getZoom() + 8)
    const radius = RADIUS_METRES / metresPerPixel
    for (const c of recent(complaints)) {
      const { x, y } = map.latLngToContainerPoint([c.lat, c.lng])
      const spot = pen.createRadialGradient(x, y, 0, x, y, radius)
      spot.addColorStop(0, `rgb(0 0 0 / ${0.42 * WEIGHT[c.severity]})`)
      spot.addColorStop(0.5, `rgb(0 0 0 / ${0.17 * WEIGHT[c.severity]})`)
      spot.addColorStop(1, 'rgb(0 0 0 / 0)')
      pen.fillStyle = spot
      pen.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
    }
    const image = pen.getImageData(0, 0, width, height)
    const colours = ramp()
    for (let i = 3; i < image.data.length; i += 4) {
      const strength = image.data[i]
      if (!strength) continue
      const at = Math.min(255, Math.round(strength * 1.35)) * 4
      image.data[i - 3] = colours[at]
      image.data[i - 2] = colours[at + 1]
      image.data[i - 1] = colours[at + 2]
      image.data[i] = Math.min(205, strength * 3.2)
    }
    pen.putImageData(image, 0, 0)
  },
}))()
