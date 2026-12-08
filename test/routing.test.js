import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isOpen } from '../src/city.js'
import { DEPOT, seedComplaints } from '../src/data.js'
import { bestOrder, cutAt, makeNetwork, nearestNode, planRound, pointAt, waysFrom } from '../src/routing.js'

// A tiny town: four junctions in a square, 100 m apart, with one one-way street (1 to 2).
const town = makeNetwork({
  centre: [0, 0], metresPerDegree: [1, 1], nodes: [0, 0, 100, 0, 100, 100, 0, 100],
  edges: [[0, 1, 0, 0, 100], [1, 2, 0, 1, 100], [2, 3, 0, 0, 100], [3, 0, 0, 0, 100]],
})

test('finds the shortest way and respects one-way streets', () => {
  assert.equal(waysFrom(town, 1).cost[2], 100)
  assert.equal(waysFrom(town, 2).cost[1], 300)
  assert.equal(waysFrom(town, 1, new Set([1])).cost[2], 300)
})

const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((x, i) => permutations(list.filter((_, j) => j !== i)).map((p) => [x, ...p])))

test('the suggested order is never longer than any other order', () => {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let round = 0; round < 20; round++) {
    const km = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => 1 + random() * 20))
    const urgent = Array.from({ length: 6 }, () => random() > 0.6)
    const length = (order) => [0, ...order.map((i) => i + 1), 7].reduce((sum, to, i, line) => (i ? sum + km[line[i - 1]][to] : 0), 0)
    const all = permutations([0, 1, 2, 3, 4, 5])
    assert.ok(Math.abs(length(bestOrder(km)) - Math.min(...all.map(length))) < 1e-9)
    const urgentFirst = all.filter((o) => o.map((i) => urgent[i]).every((u, i, l) => !u || l.slice(0, i).every(Boolean)))
    assert.ok(Math.abs(length(bestOrder(km, urgent)) - Math.min(...urgentFirst.map(length))) < 1e-9)
  }
})

const jabalpur = makeNetwork(JSON.parse(readFileSync(new URL('../src/geo/jabalpur.json', import.meta.url))))
const stops = seedComplaints().filter(isOpen).map((c) => ({ id: c.id, lat: c.lat, lng: c.lng, urgent: c.severity === 'high', since: c.history[0].at }))

test('plans a round through Jabalpur that visits every stop and ends at the depot', () => {
  const plan = planRound(jabalpur, DEPOT, stops)
  assert.deepEqual(plan.stops.map((s) => s.id).sort(), stops.map((s) => s.id).sort())
  assert.ok(plan.km < plan.reportedKm)
  assert.ok(Math.abs(plan.length / 1000 - plan.km) < plan.km * 0.02, `${plan.length} and ${plan.km}`)
  const depot = nearestNode(jabalpur, DEPOT)
  assert.deepEqual(plan.points.at(-1), [jabalpur.geo.nodes[2 * depot], jabalpur.geo.nodes[2 * depot + 1]])
  assert.ok(plan.stops.every((s, i) => i === 0 || s.at >= plan.stops[i - 1].at))
  const urgentFirst = planRound(jabalpur, DEPOT, stops, { urgentFirst: true })
  assert.ok(urgentFirst.km >= plan.km)
  assert.ok(urgentFirst.stops.findLastIndex((s) => s.urgent) < urgentFirst.stops.findIndex((s) => !s.urgent))
})

test('changing the route half way keeps what was already driven', () => {
  const plan = planRound(jabalpur, DEPOT, stops)
  const progress = plan.length * 0.4
  const from = cutAt(plan, progress)
  const left = stops.filter((s) => !from.stops.some((d) => d.id === s.id))
  const changed = planRound(jabalpur, DEPOT, left, { from })
  assert.deepEqual(pointAt(changed, progress), pointAt(plan, progress))
  assert.equal(changed.stops.length, stops.length)
})
