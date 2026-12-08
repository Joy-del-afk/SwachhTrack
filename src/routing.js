// Finds routes over the real street network. No browser or React code here, so `npm test` can check it.
//
// How it works, in three steps:
//   1. Dijkstra's algorithm finds the best drive between every pair of stops, along real streets.
//   2. Every possible visiting order is compared (Held-Karp method) and the shortest one wins.
//   3. The winning order is turned into one long line that the truck can follow.

export const MAX_STOPS = 12
// A collection truck struggles in narrow lanes, so small streets count as a little longer when choosing the way.
const PENALTY = [1, 1, 1.05, 1.15, 1.35]
// Assumptions for the time estimate, shown in the app.
export const SPEED_KMH = 20
export const MINUTES_PER_STOP = 4

/** Prepares the street data for fast searching. Every street becomes one or two one-way arcs. */
export function makeNetwork(geo) {
  const [lat0, lng0] = geo.centre
  const [perLat, perLng] = geo.metresPerDegree
  const count = geo.nodes.length / 2
  const arcs = []
  geo.edges.forEach(([a, b, kind, oneway, metres], edge) => {
    const cost = metres * PENALTY[kind]
    arcs.push({ from: a, to: b, edge, reverse: false, metres, cost })
    if (!oneway) arcs.push({ from: b, to: a, edge, reverse: true, metres, cost })
  })
  const leaving = Array.from({ length: count }, () => [])
  arcs.forEach((arc, i) => leaving[arc.from].push(i))
  return {
    geo,
    arcs,
    leaving,
    toXY: ({ lat, lng }) => [(lng - lng0) * perLng, (lat - lat0) * perLat],
    toLatLng: (x, y) => ({ lat: lat0 + y / perLat, lng: lng0 + x / perLng }),
  }
}

export function nearestNode(net, place) {
  const [x, y] = net.toXY(place)
  const { nodes } = net.geo
  let best = 0
  let bestDistance = Infinity
  for (let i = 0; i < nodes.length; i += 2) {
    const d = (nodes[i] - x) ** 2 + (nodes[i + 1] - y) ** 2
    if (d < bestDistance) [best, bestDistance] = [i / 2, d]
  }
  return best
}

/** Dijkstra's algorithm: the best way from one junction to all others. Streets in `closed` are skipped. */
export function waysFrom(net, start, closed = new Set()) {
  const cost = new Float64Array(net.leaving.length).fill(Infinity)
  const cameBy = new Int32Array(net.leaving.length).fill(-1)
  cost[start] = 0
  // A small binary heap: always hands back the junction that is cheapest to reach.
  const heap = [[0, start]]
  const swap = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]] }
  while (heap.length) {
    const [reached, node] = heap[0]
    const last = heap.pop()
    if (heap.length) {
      heap[0] = last
      for (let i = 0; ;) {
        let small = i
        for (const child of [2 * i + 1, 2 * i + 2]) if (child < heap.length && heap[child][0] < heap[small][0]) small = child
        if (small === i) break
        swap(i, small)
        i = small
      }
    }
    if (reached > cost[node]) continue
    for (const index of net.leaving[node]) {
      const arc = net.arcs[index]
      const next = reached + arc.cost
      if (next >= cost[arc.to] || closed.has(arc.edge)) continue
      cost[arc.to] = next
      cameBy[arc.to] = index
      heap.push([next, arc.to])
      for (let i = heap.length - 1; i && heap[i][0] < heap[(i - 1) >> 1][0]; i = (i - 1) >> 1) swap(i, (i - 1) >> 1)
    }
  }
  return { start, cost, cameBy }
}

/** The list of arcs to drive from `ways.start` to `target`, or null if it cannot be reached. */
function drive(net, ways, target) {
  if (ways.cost[target] === Infinity) return null
  const list = []
  for (let node = target; node !== ways.start; node = net.arcs[list.at(-1)].from) list.push(ways.cameBy[node])
  return list.reverse()
}

/**
 * Compares every possible order and returns the shortest one.
 * `km[a][b]` is the length from a to b. Row 0 is the start, the last row is the end, and the stops are in between.
 * With `urgent` (true or false for each stop), all urgent stops come before the others.
 */
export function bestOrder(km, urgent = null) {
  const n = km.length - 2
  if (n <= 0) return []
  const full = (1 << n) - 1
  const urgentMask = urgent ? urgent.reduce((mask, u, i) => (u ? mask | (1 << i) : mask), 0) : 0
  const size = (full + 1) * n
  const best = new Float64Array(size).fill(Infinity)
  const before = new Int8Array(size).fill(-1)
  const allowed = (i, done) => !urgentMask || urgentMask & (1 << i) || (done & urgentMask) === urgentMask
  for (let i = 0; i < n; i++) if (allowed(i, 0)) best[(1 << i) * n + i] = km[0][i + 1]
  for (let done = 1; done <= full; done++) {
    for (let last = 0; last < n; last++) {
      const soFar = best[done * n + last]
      if (soFar === Infinity) continue
      for (let next = 0; next < n; next++) {
        if (done & (1 << next) || !allowed(next, done)) continue
        const at = (done | (1 << next)) * n + next
        const total = soFar + km[last + 1][next + 1]
        if (total < best[at]) [best[at], before[at]] = [total, last]
      }
    }
  }
  let last = 0
  for (let i = 1; i < n; i++) if (best[full * n + i] + km[i + 1][n + 1] < best[full * n + last] + km[last + 1][n + 1]) last = i
  const order = []
  for (let done = full; last >= 0;) {
    order.push(last)
    const previous = before[done * n + last]
    done &= ~(1 << last)
    last = previous
  }
  return order.reverse()
}

const lengthOf = (net, arcs) => arcs.reduce((sum, i) => sum + net.arcs[i].metres, 0)

/**
 * Plans a round: start, all stops in the shortest order, then the depot.
 * Each stop needs { id, lat, lng, urgent, since }. Returns null if a stop cannot be reached.
 * `from` continues an earlier plan from a point on its line, which is how the route is changed mid-round.
 */
export function planRound(net, depot, stops, { urgentFirst = false, closed = new Set(), from = null } = {}) {
  const depotNode = nearestNode(net, depot)
  const nodes = [from ? from.node : depotNode, ...stops.map((s) => nearestNode(net, s)), depotNode]
  const ways = nodes.slice(0, -1).map((node) => waysFrom(net, node, closed))
  const drives = ways.map((w) => nodes.map((node) => drive(net, w, node)))
  if (drives.some((row) => row.some((d) => d === null))) return null
  const metres = drives.map((row) => row.map((d) => lengthOf(net, d)))
  const km = [...metres, nodes.map(() => Infinity)]
  const total = (order) => {
    const line = [0, ...order.map((i) => i + 1), nodes.length - 1]
    return line.slice(1).reduce((sum, to, i) => sum + metres[line[i]][to], 0)
  }
  const order = bestOrder(km, urgentFirst ? stops.map((s) => s.urgent) : null)
  const asReported = stops.map((_, i) => i).sort((a, b) => stops[a].since - stops[b].since)

  // Join the drives into one line. `marks` remembers how far along the line each junction is.
  const points = from ? from.points.slice() : [[net.geo.nodes[2 * depotNode], net.geo.nodes[2 * depotNode + 1]]]
  const along = from ? from.along.slice() : [0]
  const marks = from ? from.marks.slice() : [{ node: depotNode, at: 0, edge: -1 }]
  const reached = from ? from.stops.slice() : []
  const add = (x, y) => {
    const [px, py] = points.at(-1)
    if (px === x && py === y) return
    along.push(along.at(-1) + Math.hypot(x - px, y - py))
    points.push([x, y])
  }
  let previous = 0
  for (const next of [...order.map((i) => i + 1), nodes.length - 1]) {
    for (const index of drives[previous][next]) {
      const arc = net.arcs[index]
      const bends = net.geo.edges[arc.edge].slice(5)
      for (let i = 0; i < bends.length; i += 2) {
        const at = arc.reverse ? bends.length - 2 - i : i
        add(bends[at], bends[at + 1])
      }
      add(net.geo.nodes[2 * arc.to], net.geo.nodes[2 * arc.to + 1])
      marks.push({ node: arc.to, at: along.at(-1), edge: arc.edge })
    }
    if (next < nodes.length - 1) reached.push({ ...stops[next - 1], at: along.at(-1) })
    previous = next
  }
  return { points, along, marks, stops: reached, length: along.at(-1), km: total(order) / 1000, reportedKm: total(asReported) / 1000, closed }
}

/** The next junction the truck will reach, with everything already driven. Used as `from` in planRound. */
export function cutAt(plan, progress) {
  const mark = plan.marks.find((m) => m.at >= progress) ?? plan.marks.at(-1)
  const end = plan.along.findIndex((d) => d >= mark.at - 1e-6)
  return {
    node: mark.node,
    at: mark.at,
    points: plan.points.slice(0, end + 1),
    along: plan.along.slice(0, end + 1),
    marks: plan.marks.filter((m) => m.at <= mark.at),
    stops: plan.stops.filter((s) => s.at <= progress),
  }
}

/** Where the truck is after `progress` metres, and which way it faces (in network metres). */
export function pointAt(plan, progress) {
  const { along, points } = plan
  let low = 0
  let high = along.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (along[middle] < progress) low = middle + 1
    else high = middle
  }
  const i = Math.max(1, low)
  if (points.length < 2) return { x: points[0][0], y: points[0][1], angle: 0 }
  const [ax, ay] = points[i - 1]
  const [bx, by] = points[i]
  const t = Math.min(1, Math.max(0, (progress - along[i - 1]) / (along[i] - along[i - 1])))
  return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle: Math.atan2(by - ay, bx - ax) }
}

export const minutesFor = (km, stops) => Math.round((km / SPEED_KMH) * 60 + stops * MINUTES_PER_STOP)

/** Number of possible orders for n stops: n! */
export const ordersFor = (n) => (n <= 1 ? 1 : n * ordersFor(n - 1))
