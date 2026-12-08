// Smart bins, neighbourhood scores and statistics. No browser or React code here.
import { statusOf } from './complaints.js'
import { LOCALITIES } from './data.js'

const DAY = 86_400_000
export const NEARLY_FULL = 80

export const binLevel = (fill) => (fill >= NEARLY_FULL ? 'full' : fill >= 55 ? 'filling' : 'ok')

/** Moves every simulated bin forward in time. */
export const passHours = (bins, hours) => bins.map((b) => ({ ...b, fill: Math.min(100, Math.round(b.fill + b.rate * hours)) }))

/** Hours until a bin is full if it keeps filling at the same speed. */
export const hoursLeft = (bin) => Math.max(0, Math.round((100 - bin.fill) / bin.rate))

export const isOpen = (c) => statusOf(c) !== 'resolved'

const OPEN_COST = { low: 4, medium: 8, high: 14 }

/**
 * Cleanliness score from 0 to 100 for each locality, best first.
 * Starts at 100. Open reports and nearly full bins take points away. Recent clean-ups and sorting at home add a few back.
 */
export function cleanliness(complaints, bins, { home, sortedToday = 0 } = {}, now = Date.now()) {
  return LOCALITIES.map((place) => {
    const here = complaints.filter((c) => c.localityId === place.id)
    const open = here.filter(isOpen)
    const cleaned = here.filter((c) => !isOpen(c) && now - c.history.at(-1).at < 7 * DAY).length
    const fullBins = bins.filter((b) => b.localityId === place.id && b.fill >= NEARLY_FULL).length
    const lost = open.reduce((sum, c) => sum + OPEN_COST[c.severity], 0) + fullBins * 5
    const gained = Math.min(6, cleaned * 2) + (place.id === home ? Math.min(4, sortedToday) : 0)
    return { id: place.id, score: Math.max(0, Math.min(100, 94 - lost + gained)), open: open.length, cleaned, fullBins }
  }).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
}

/** New and resolved reports for each of the last `days` days, oldest first. */
export function perDay(complaints, days = 14, now = Date.now()) {
  const start = new Date(now).setHours(0, 0, 0, 0)
  return Array.from({ length: days }, (_, i) => {
    const from = new Date(start)
    from.setDate(from.getDate() - (days - 1 - i))
    const to = new Date(from)
    to.setDate(to.getDate() + 1)
    const inside = (at) => at >= from.getTime() && at < to.getTime()
    return {
      day: from.getTime(),
      sent: complaints.filter((c) => inside(c.history[0].at)).length,
      resolved: complaints.filter((c) => !isOpen(c) && inside(c.history.at(-1).at)).length,
    }
  })
}

/** The middle value of the hours from report to clean-up, or null if nothing is resolved. */
export function usualHours(complaints) {
  const hours = complaints.filter((c) => !isOpen(c)).map((c) => (c.history.at(-1).at - c.history[0].at) / 3_600_000).sort((a, b) => a - b)
  if (!hours.length) return null
  const middle = hours.length >> 1
  return hours.length % 2 ? hours[middle] : (hours[middle - 1] + hours[middle]) / 2
}
