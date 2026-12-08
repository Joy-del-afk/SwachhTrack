// The collection round: planning it, driving it and changing it on the way. The truck is simulated.
import { useSyncExternalStore } from 'react'
import { isOpen } from './city.js'
import { DEPOT } from './data.js'
import { cutAt, makeNetwork, MAX_STOPS, planRound } from './routing.js'
import { addSurprise, emptyBin, getBins, getComplaints, startWork } from './store.js'

let network
/** The street network is large, so it loads only when a page needs it. */
export const loadNetwork = () => (network ??= import('./geo/jabalpur.json').then((geo) => makeNetwork(geo.default)))

const reportStop = (c) => ({ id: c.id, kind: 'report', localityId: c.localityId, category: c.category, lat: c.lat, lng: c.lng, urgent: c.severity === 'high', since: c.history[0].at })
// Bins have no report time. They count as reported last, the fullest first.
const binStop = (b) => ({ id: b.id, kind: 'bin', localityId: b.localityId, lat: b.lat, lng: b.lng, urgent: b.fill >= 95, since: Number.MAX_SAFE_INTEGER - b.fill })

/** Everything that could be on a round: open reports, then bins from the fullest down. */
export const possibleStops = (complaints, bins) => [
  ...complaints.filter(isOpen).sort((a, b) => ['high', 'medium', 'low'].indexOf(a.severity) - ['high', 'medium', 'low'].indexOf(b.severity)).map(reportStop),
  ...bins.toSorted((a, b) => b.fill - a.fill).map(binStop),
]

/** The stops chosen for you: serious and medium reports, and bins that are 90% full or more. */
export const suggestedStops = (complaints, bins) =>
  possibleStops(complaints, bins)
    .filter((s) => (s.kind === 'bin' ? bins.find((b) => b.id === s.id).fill >= 90 : complaints.find((c) => c.id === s.id).severity !== 'low'))
    .slice(0, MAX_STOPS - 2)
    .map((s) => s.id)

// state: 'planned', 'driving', 'paused' or 'finished'. `change` describes the last change made on the way.
const EMPTY = { state: 'empty', plan: null, done: [], urgentFirst: false, change: null, speed: 1 }
let round = EMPTY
let progress = 0
const listeners = new Set()
const set = (next) => {
  round = { ...round, ...next }
  listeners.forEach((listener) => listener())
}
export const useRound = () => useSyncExternalStore((run) => { listeners.add(run); return () => listeners.delete(run) }, () => round)
export const getRound = () => round
/** How far the truck has driven, in metres. Read on every animation frame, so it is not React state. */
export const getProgress = () => progress

export function clearRound() {
  progress = 0
  round = EMPTY
  listeners.forEach((listener) => listener())
}

const stopsFor = (ids) => possibleStops(getComplaints(), getBins()).filter((s) => ids.includes(s.id))

/** Returns false if there is nothing to plan or a stop cannot be reached by road. */
export async function makePlan(ids, urgentFirst) {
  const net = await loadNetwork()
  const stops = stopsFor(ids)
  const plan = stops.length ? planRound(net, DEPOT, stops, { urgentFirst }) : null
  if (!plan) return false
  progress = 0
  set({ state: 'planned', plan, done: [], urgentFirst, change: null })
  return true
}

// The whole round takes about a minute to watch at normal speed.
const SECONDS = 60
let frame = 0
let last = 0

function step(now) {
  const { plan, done, speed } = round
  progress = Math.min(plan.length, progress + (Math.min(100, now - last) / 1000) * (plan.length / SECONDS) * speed)
  last = now
  const reached = plan.stops.filter((s) => s.at <= progress && !done.includes(s.id))
  if (reached.length) {
    try {
      reached.filter((s) => s.kind === 'bin').forEach((s) => emptyBin(s.id))
    } catch {
      // Storage is blocked: the round still runs, the bin levels just stay as they were.
    }
    set({ done: [...done, ...reached.map((s) => s.id)] })
  }
  if (progress >= plan.length) return set({ state: 'finished' })
  frame = requestAnimationFrame(step)
}

export function drive() {
  startWork(round.plan.stops.filter((s) => s.kind === 'report').map((s) => s.id))
  set({ state: 'driving' })
  last = performance.now()
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(step)
}

export function pause() {
  cancelAnimationFrame(frame)
  set({ state: 'paused' })
}

export const setSpeed = (speed) => set({ speed })

/** Plans the rest of the round again from where the truck is now. Returns null if a stop cannot be reached. */
async function planRest(ids, closed) {
  const net = await loadNetwork()
  const from = cutAt(round.plan, progress)
  const left = stopsFor(ids.filter((id) => !from.stops.some((s) => s.id === id)))
  const plan = planRound(net, DEPOT, left, { urgentFirst: round.urgentFirst, closed, from })
  return plan && { plan, change: { from: (round.plan.length - from.at) / 1000, to: (plan.length - from.at) / 1000 } }
}
const use = ({ plan, change }, about) => set({ plan, change: { ...change, ...about } })

export async function newUrgentStop() {
  const ids = round.plan.stops.map((s) => s.id)
  if (ids.length - round.done.length >= MAX_STOPS) return false
  const report = addSurprise()
  if (round.state !== 'planned') startWork([report.id])
  const next = await planRest([...ids, report.id], round.plan.closed)
  if (next) use(next, { kind: 'stop', localityId: report.localityId })
  return Boolean(next)
}

/**
 * Closes 800 m of the route, as roadworks or a procession would.
 * Looks at six places ahead, skips any that would cut a stop off, and closes the one that matters most.
 */
export async function blockRoadAhead() {
  const ids = round.plan.stops.map((s) => s.id)
  let worst = null
  for (let i = 0; i < 6; i++) {
    const start = progress + 500 + i * 600
    const edges = round.plan.marks.filter((m) => m.edge >= 0 && m.at > start && m.at < start + 800).map((m) => m.edge)
    const next = edges.length ? await planRest(ids, new Set([...round.plan.closed, ...edges])) : null
    if (next && next.change.to > (worst?.change.to ?? 0)) worst = { ...next, edges }
  }
  if (worst) use(worst, { kind: 'road', edges: worst.edges })
  return Boolean(worst)
}
