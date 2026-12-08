// The parts of the model that never change: land, water, streets, railway, buildings and trees.
// Streets, water, parks and railway are real (OpenStreetMap). Buildings and trees are invented and placed along the real streets.
import * as THREE from 'three'

export const SCALE = 0.01
const W = -71, E = 70, N = -75.5, S = 78.5

/** Repeatable random numbers, so the model looks the same every time. */
function randomFrom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

const flat = (color, offset = 0) => new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -offset, polygonOffsetUnits: -offset * 4 })

/** A flat strip along a line of [x, z] points. Returns corner positions, 6 for every piece of the line. */
export function strip(points, width, y, out = [], overlap = 0.35) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]
    const [bx, bz] = points[i]
    const length = Math.hypot(bx - ax, bz - az) || 1
    const dx = (bx - ax) / length, dz = (bz - az) / length
    const sx = (-dz * width) / 2, sz = (dx * width) / 2
    // Each piece is a little too long, which closes the gaps at bends.
    const more = width * overlap
    const x1 = ax - dx * more, z1 = az - dz * more, x2 = bx + dx * more, z2 = bz + dz * more
    out.push(x1 + sx, y, z1 + sz, x2 + sx, y, z2 + sz, x2 - sx, y, z2 - sz, x1 + sx, y, z1 + sz, x2 - sx, y, z2 - sz, x1 - sx, y, z1 - sz)
  }
  return out
}

export function stripGeometry(positions) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  const up = new Float32Array(positions.length)
  for (let i = 1; i < up.length; i += 3) up[i] = 1
  geometry.setAttribute('normal', new THREE.BufferAttribute(up, 3))
  return geometry
}

const pairs = (list, from = 0) => {
  const points = []
  for (let i = from; i < list.length; i += 2) points.push([list[i] * SCALE, -list[i + 1] * SCALE])
  return points
}

function area(list, color, y, offset) {
  const shape = new THREE.Shape(pairs(list).map(([x, z]) => new THREE.Vector2(x, -z)))
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), flat(color, offset))
  mesh.position.y = y
  mesh.receiveShadow = true
  return mesh
}

const insideArea = (points, x, z) => {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, az] = points[i], [bx, bz] = points[j]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside
  }
  return inside
}

export function makeGround(geo, keepClear) {
  const ground = new THREE.Group()
  const random = randomFrom(4831)

  // The board the model stands on
  const r = 3
  const board = new THREE.Shape()
  board.moveTo(W + r, N); board.lineTo(E - r, N); board.quadraticCurveTo(E, N, E, N + r)
  board.lineTo(E, S - r); board.quadraticCurveTo(E, S, E - r, S); board.lineTo(W + r, S); board.quadraticCurveTo(W, S, W, S - r)
  board.lineTo(W, N + r); board.quadraticCurveTo(W, N, W + r, N)
  const slab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(board, { depth: 2.2, bevelEnabled: false, curveSegments: 8 }).rotateX(Math.PI / 2),
    [new THREE.MeshLambertMaterial({ color: '#cde4d5' }), new THREE.MeshLambertMaterial({ color: '#0b4a35' })],
  )
  slab.receiveShadow = true
  ground.add(slab)

  for (const list of geo.parks) ground.add(area(list, '#93c99c', 0.02, 1))
  for (const list of geo.water) ground.add(area(list, '#7cc0cf', 0.03, 2))

  // Streets, one mesh for each size. Bigger streets lie on top.
  const { nodes, edges } = geo
  const line = ([a, b, , , , ...bends]) => [
    [nodes[2 * a] * SCALE, -nodes[2 * a + 1] * SCALE], ...pairs(bends), [nodes[2 * b] * SCALE, -nodes[2 * b + 1] * SCALE],
  ]
  const WIDTH = [0.95, 0.8, 0.55, 0.3, 0.19]
  const COLOUR = ['#ffffff', '#ffffff', '#ffffff', '#f7fbf8', '#eff6f1']
  for (let kind = 4; kind >= 0; kind--) {
    const positions = []
    for (const edge of edges) if (edge[2] === kind) strip(line(edge), WIDTH[kind], 0.045 + (4 - kind) * 0.008, positions)
    const mesh = new THREE.Mesh(stripGeometry(positions), flat(COLOUR[kind], 7 - kind))
    mesh.receiveShadow = true
    ground.add(mesh)
  }
  const rails = []
  for (const list of geo.rail) strip(pairs(list), 0.26, 0.09, rails)
  ground.add(new THREE.Mesh(stripGeometry(rails), flat('#8aa296', 9)))

  // A grid of small squares remembers what is already taken: big streets, railway, water, stops and other buildings.
  const CELL = 0.5
  const columns = Math.ceil((E - W) / CELL)
  const taken = new Uint8Array(columns * Math.ceil((S - N) / CELL))
  const cell = (x, z) => Math.floor((z - N) / CELL) * columns + Math.floor((x - W) / CELL)
  const take = (x, z, around) => {
    for (let i = -around; i <= around; i++) for (let j = -around; j <= around; j++) taken[cell(x + i * CELL, z + j * CELL)] = 1
  }
  const along = (points, every, visit) => {
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i]
      const length = Math.hypot(bx - ax, bz - az)
      for (let d = every / 2; d < length; d += every) visit(ax + ((bx - ax) * d) / length, az + ((bz - az) * d) / length, (bx - ax) / length, (bz - az) / length)
    }
  }
  for (const edge of edges) if (edge[2] <= 2) along([...line(edge)], 0.3, (x, z) => take(x, z, edge[2] < 2 ? 2 : 1))
  for (const list of geo.rail) along(pairs(list), 0.3, (x, z) => take(x, z, 1))
  for (const { x, z, radius } of keepClear) take(x, z, Math.ceil(radius / CELL))
  const water = geo.water.map((list) => pairs(list))
  const parks = geo.parks.map((list) => pairs(list))

  const buildings = []
  const trees = []
  const PALETTE = [['#ffffff', 50], ['#f3f7f3', 74], ['#dfeae3', 88], ['#b4d2c3', 94], ['#efcf8d', 97], ['#2b7a60', 100]]
  for (const edge of edges) {
    if (edge[2] < 2) continue
    along(line(edge), edge[2] === 4 ? 0.72 : 0.85, (x, z, dx, dz) => {
      for (const side of [-1, 1]) {
        const away = 0.46 + random() * 0.16
        const bx = x - dz * away * side, bz = z + dx * away * side
        if (bx < W + 1 || bx > E - 1 || bz < N + 1 || bz > S - 1 || taken[cell(bx, bz)]) continue
        if (random() > 0.78 || water.some((p) => insideArea(p, bx, bz))) continue
        if (parks.some((p) => insideArea(p, bx, bz)) || random() < 0.07) {
          trees.push([bx, bz])
          continue
        }
        taken[cell(bx, bz)] = 1
        // Taller near the old city and the main markets, lower at the edges.
        const centre = Math.exp(-((bx + 1) ** 2 + (bz + 4) ** 2) / 520)
        const height = 0.3 + random() * 0.34 + centre * random() ** 3 * 3.2
        const pick = random() * 100
        buildings.push({ x: bx, z: bz, w: 0.46 + random() * 0.22, d: 0.42 + random() * 0.24, height, turn: Math.atan2(dx, dz), colour: PALETTE.find(([, limit]) => pick <= limit)[0] })
        if (height > 1.3) buildings.push({ ...buildings.at(-1), w: 0.3, d: 0.3, height: height * 1.18 })
      }
    })
  }
  for (const points of parks) {
    const xs = points.map((p) => p[0]), zs = points.map((p) => p[1])
    const left = Math.min(...xs), top = Math.min(...zs), width = Math.max(...xs) - left, depth = Math.max(...zs) - top
    for (let i = 0; i < width * depth * 2.2; i++) {
      const x = left + random() * width, z = top + random() * depth
      if (insideArea(points, x, z)) trees.push([x, z])
    }
  }
  // Countryside trees where nothing else stands, mostly towards the hills and the river.
  for (let i = 0; i < 4200; i++) {
    const x = W + 2 + random() * (E - W - 4), z = N + 2 + random() * (S - N - 4)
    const empty = [-2, -1, 0, 1, 2].every((j) => [-2, 0, 2].every((k) => !taken[cell(x + j * CELL, z + k * CELL)]))
    if (empty && Math.sin(x * 0.13 + 1) + Math.cos(z * 0.11) > -0.2 && !water.some((p) => insideArea(p, x, z))) trees.push([x, z])
  }

  // Thousands of boxes drawn in one go. The lower corners are darker, which looks like soft shade between houses.
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const shade = new Float32Array(unit.attributes.position.count * 3)
  for (let i = 0; i < unit.attributes.position.count; i++) shade.fill(unit.attributes.position.getY(i) > 0.5 ? 1 : 0.74, i * 3, i * 3 + 3)
  unit.setAttribute('color', new THREE.BufferAttribute(shade, 3))
  const place = new THREE.Object3D()
  const many = (geometry, list, mat, set) => {
    const mesh = new THREE.InstancedMesh(geometry, mat, list.length)
    list.forEach((item, i) => {
      mesh.setColorAt(i, set(item, place))
      place.updateMatrix()
      mesh.setMatrixAt(i, place.matrix)
    })
    mesh.castShadow = true
    mesh.receiveShadow = true
    ground.add(mesh)
  }
  const colour = new THREE.Color()
  many(unit, buildings, new THREE.MeshLambertMaterial({ vertexColors: true }), (b, p) => {
    p.position.set(b.x, 0.04, b.z)
    p.rotation.set(0, b.turn, 0)
    p.scale.set(b.w, b.height, b.d)
    return colour.set(b.colour)
  })
  many(new THREE.IcosahedronGeometry(0.26, 0), trees, new THREE.MeshLambertMaterial(), ([x, z], p) => {
    const size = 0.75 + random() * 0.9
    p.position.set(x, 0.16 * size, z)
    p.rotation.set(0, random() * 6, 0)
    p.scale.set(size, size * 1.25, size)
    return colour.set(['#4f9d6b', '#3b8559', '#6db381', '#2f7350'][Math.floor(random() * 4)])
  })
  return ground
}
