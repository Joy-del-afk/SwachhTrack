// Everything is saved in this browser's localStorage. There is no server.
// shortcut: each browser has its own data, add a small API when several devices must share reports.
import { useSyncExternalStore } from 'react'
import { passHours } from './city.js'
import { createComplaint, withStatus } from './complaints.js'
import { LOCALITIES, seedBins, seedComplaints, SURPRISES } from './data.js'
import { logActivity, logConfirm, seedEco } from './eco.js'

/** One saved value that React can follow. `save` throws if the browser refuses, so nothing is shown as saved when it was not. */
function savedValue(key, seed, isValid) {
  const listeners = new Set()
  const load = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      if (isValid(saved)) return saved
    } catch {
      // Unreadable or blocked storage: start from the demo data.
    }
    return seed()
  }
  let value = load()
  const publish = (next) => {
    value = next
    listeners.forEach((listener) => listener())
  }
  // Keeps two open tabs in step.
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) publish(load())
  })
  const subscribe = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
  return {
    get: () => value,
    use: () => useSyncExternalStore(subscribe, () => value),
    save(next) {
      localStorage.setItem(key, JSON.stringify(next))
      publish(next)
    },
    reset() { this.save(seed()) },
  }
}

const complaints = savedValue('swachhtrack-complaints-v2', seedComplaints, Array.isArray)
const bins = savedValue('swachhtrack-bins-v1', seedBins, Array.isArray)
const eco = savedValue('swachhtrack-eco-v1', seedEco, (saved) => Array.isArray(saved?.log))

export const useComplaints = complaints.use
export const useBins = bins.use
export const useEco = eco.use
export const getComplaints = complaints.get
export const getBins = bins.get

export function addComplaint(draft) {
  const complaint = createComplaint(draft, complaints.get())
  complaints.save([complaint, ...complaints.get()])
  return complaint
}

const changeReports = (ids, change) => complaints.save(complaints.get().map((c) => (ids.includes(c.id) ? change(c) : c)))

export const setStatus = (id, status, extra) => changeReports([id], (c) => withStatus(c, status, extra))

/** Reports on a round that has started are being worked on. */
export const startWork = (ids) => changeReports(ids, (c) => (c.history.at(-1).status === 'pending' ? withStatus(c, 'progress') : c))

/** The citizen checked the place: either it is clean, or the report opens again. */
export function answerPickup(id, isClean) {
  if (isClean) {
    changeReports([id], (c) => ({ ...c, confirmed: true }))
    eco.save(logConfirm(eco.get(), id))
  } else {
    changeReports([id], (c) => ({ ...withStatus(c, 'pending', { reopened: true }), confirmed: false }))
  }
}

/** Adds an invented urgent report, for showing how a route changes during a round. */
export function addSurprise() {
  const { localityId, offset } = SURPRISES[complaints.get().filter((c) => c.surprise).length % SURPRISES.length]
  const place = LOCALITIES.find((l) => l.id === localityId)
  const made = createComplaint({
    category: 'overflowing', severity: 'high', localityId, pin: { lat: place.lat + offset[0], lng: place.lng + offset[1] },
    landmark: '', description: '', photo: null,
  }, complaints.get())
  const report = {
    ...made, mine: false, simulated: true, surprise: true, landmark: null,
    description: { en: 'Urgent report added during a demonstration round.', hi: 'डेमो राउंड के दौरान जोड़ी गई ज़रूरी शिकायत।' },
  }
  complaints.save([report, ...complaints.get()])
  return report
}

export const emptyBin = (id) => bins.save(bins.get().map((b) => (b.id === id ? { ...b, fill: 0 } : b)))
export const letHoursPass = (hours) => bins.save(passHours(bins.get(), hours))

export const logRecycling = (id) => eco.save(logActivity(eco.get(), id))
export const setHome = (home) => eco.save({ ...eco.get(), home })

export function resetDemo() {
  complaints.reset()
  bins.reset()
  eco.reset()
}
