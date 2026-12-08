// All reports live in this browser's localStorage. There is no server.
// shortcut: each browser has its own data, add a small API when several devices must share reports.
import { useSyncExternalStore } from 'react'
import { createComplaint } from './complaints.js'
import { seedComplaints } from './data.js'

const KEY = 'swachhtrack-complaints-v1'
const listeners = new Set()

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(saved)) return saved
  } catch {
    // Unreadable or blocked storage: start from the demo data.
  }
  return seedComplaints()
}

let complaints = load()

function publish(next) {
  complaints = next
  listeners.forEach((listener) => listener())
}

/** Throws if the browser refuses to save, so a report is never shown as sent when it was not kept. */
function save(next) {
  localStorage.setItem(KEY, JSON.stringify(next))
  publish(next)
}

// Keeps two open tabs in step.
window.addEventListener('storage', (event) => {
  if (event.key === KEY || event.key === null) publish(load())
})

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useComplaints = () => useSyncExternalStore(subscribe, () => complaints)

export function addComplaint(draft) {
  const complaint = createComplaint(draft, complaints)
  save([complaint, ...complaints])
  return complaint
}

export const resetDemo = () => save(seedComplaints())
