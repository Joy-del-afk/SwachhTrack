// Small 3D models made from simple shapes: the truck, the bins, the report pins and the depot.
// One unit is 100 metres, so these are giants compared with the streets. That is on purpose: they must be easy to see.
import * as THREE from 'three'

const material = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra })
const forest = material('#0b4a35')
const emerald = material('#10b981')
const white = material('#ffffff')
const dark = material('#1d2b26')
const glass = material('#27473d')

function add(parent, geometry, mat, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, mat)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)

/** A garbage truck that drives towards +x. */
export function makeTruck() {
  const truck = new THREE.Group()
  add(truck, box(4.5, 0.25, 1.2), dark, [0, 0.55, 0])
  // Cab
  add(truck, box(1.1, 1.35, 1.5), white, [1.75, 1.25, 0])
  add(truck, box(0.06, 0.55, 1.3), glass, [2.31, 1.5, 0])
  add(truck, box(0.6, 0.45, 1.54), glass, [1.85, 1.52, 0])
  add(truck, box(0.08, 0.2, 1.4), emerald, [2.31, 0.95, 0])
  add(truck, box(0.3, 0.14, 0.7), material('#f59e0b', { emissive: '#8a4b00' }), [1.75, 2, 0])
  // Body with a rounded roof
  const side = new THREE.Shape()
  side.moveTo(-0.8, 0)
  side.lineTo(0.8, 0)
  side.lineTo(0.8, 1.25)
  side.quadraticCurveTo(0.8, 1.6, 0.45, 1.6)
  side.lineTo(-0.45, 1.6)
  side.quadraticCurveTo(-0.8, 1.6, -0.8, 1.25)
  const body = new THREE.ExtrudeGeometry(side, { depth: 2.5, bevelEnabled: false, curveSegments: 5 })
  add(truck, body, emerald, [-1.45, 0.7, 0], [0, Math.PI / 2, 0])
  for (const x of [-1.0, -0.35, 0.3, 0.9]) add(truck, box(0.1, 1.35, 1.7), forest, [x, 1.4, 0])
  // Loader at the back
  add(truck, box(0.9, 1.5, 1.55), forest, [-1.85, 1.4, 0], [0, 0, 0.16])
  add(truck, box(0.5, 0.5, 1.4), dark, [-2.2, 0.95, 0])
  const wheel = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14)
  for (const x of [-1.35, -0.55, 1.65]) for (const z of [-0.68, 0.68]) add(truck, wheel, dark, [x, 0.42, z], [Math.PI / 2, 0, 0])
  return truck
}

export const BIN_COLOURS = { ok: '#22a565', filling: '#f59e0b', full: '#dc3b2a' }
const bags = material('#34443d')
// A four-sided cylinder that is wider at the top makes a good bin.
const binShape = new THREE.CylinderGeometry(1.2, 0.9, 2.4, 4, 1).rotateY(Math.PI / 4)
const fillShape = new THREE.CylinderGeometry(1.08, 0.82, 2.3, 4, 1).rotateY(Math.PI / 4).translate(0, 1.15, 0)
const bag = new THREE.IcosahedronGeometry(0.5, 1)

/** A wheelie bin with see-through sides, filled up to `fill` percent. */
export function makeBin(fill, level) {
  const bin = new THREE.Group()
  const shell = add(bin, binShape, material('#eaf5ef', { transparent: true, opacity: 0.42, depthWrite: false }), [0, 1.55, 0])
  shell.castShadow = false
  const inside = add(bin, fillShape, material(BIN_COLOURS[level], { emissive: BIN_COLOURS[level], emissiveIntensity: 0.18 }), [0, 0.4, 0])
  inside.scale.y = Math.max(0.03, fill / 100)
  add(bin, box(1.85, 0.16, 1.85), forest, [0, 0.35, 0])
  for (const [x, z] of [[0.85, 0.85], [-0.85, 0.85], [0.85, -0.85], [-0.85, -0.85]]) {
    const post = add(bin, box(0.13, 2.45, 0.13), forest, [x * 0.86, 1.55, z * 0.86])
    post.rotation.set(z * 0.07, 0, -x * 0.07)
  }
  add(bin, box(2, 0.16, 2), forest, [0, 2.78, 0]).visible = level !== 'full'
  const lid = new THREE.Group()
  lid.position.set(0, 2.85, -0.95)
  add(lid, box(2, 0.18, 2), forest, [0, 0, 0.95])
  add(lid, box(0.9, 0.16, 0.2), forest, [0, 0.05, 1.98])
  if (level === 'full') {
    lid.rotation.x = -0.75
    for (const [x, y, z, s] of [[-0.35, 2.85, 0.3, 1], [0.4, 2.9, 0.1, 1.1], [0.1, 3.15, 0.35, 0.8], [1.35, 0.45, 0.9, 0.9]]) {
      const b = add(bin, bag, bags, [x, y, z])
      b.scale.setScalar(s)
    }
  }
  bin.add(lid)
  for (const x of [-0.7, 0.7]) add(bin, new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12), dark, [x, 0.3, -0.85], [0, 0, Math.PI / 2])
  return bin
}

const STATUS = { pending: '#f59e0b', progress: '#3b82f6', resolved: '#22c55e' }

/** A map pin. Serious reports get a bigger pin. */
export function makePin(status, severity) {
  const pin = new THREE.Group()
  const colour = material(STATUS[status], { emissive: STATUS[status], emissiveIntensity: 0.25 })
  add(pin, new THREE.ConeGeometry(0.72, 1.9, 18).rotateX(Math.PI), colour, [0, 0.95, 0])
  add(pin, new THREE.SphereGeometry(0.95, 20, 14), colour, [0, 2.25, 0])
  add(pin, new THREE.SphereGeometry(0.46, 14, 10), white, [0, 2.45, 0.62]).name = 'eye'
  pin.scale.setScalar({ low: 0.7, medium: 0.9, high: 1.15 }[severity])
  return pin
}

export function makeDepot() {
  const depot = new THREE.Group()
  add(depot, box(4.6, 0.14, 3.6), material('#c9dcd1'), [0, 0.1, 0])
  add(depot, box(3.2, 1.5, 2), white, [-0.3, 0.85, -0.5])
  add(depot, box(3.5, 0.22, 2.3), forest, [-0.3, 1.68, -0.5])
  for (const x of [-1.3, -0.3, 0.7]) add(depot, box(0.75, 1, 0.06), emerald, [x, 0.65, 0.52])
  add(depot, box(0.1, 3.4, 0.1), dark, [1.8, 1.7, 1.2])
  add(depot, box(1.1, 0.65, 0.05), emerald, [1.3, 3.05, 1.2])
  return depot
}
