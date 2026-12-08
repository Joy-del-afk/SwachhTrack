// Rules about reports. No browser or React code here, so `npm test` can check it.
import { BOUNDS, CATEGORIES, LOCALITIES, SEVERITIES } from './data.js'

export const MAX_DESCRIPTION = 500

export const statusOf = (complaint) => complaint.history.at(-1).status

export const insideCity = ({ lat, lng }) =>
  lat >= BOUNDS.south && lat <= BOUNDS.north && lng >= BOUNDS.west && lng <= BOUNDS.east

/** Straight-line distance in km between two { lat, lng } points. */
export function distanceKm(a, b) {
  const rad = (deg) => (deg * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

/** Keeps the chosen locality if the pin is still near it, otherwise picks the closest one. */
export function localityForPin(pin, currentId) {
  const current = LOCALITIES.find((l) => l.id === currentId)
  if (current && distanceKm(pin, current) <= 2) return currentId
  return LOCALITIES.reduce((best, l) => (distanceKm(pin, l) < distanceKm(pin, best) ? l : best)).id
}

/** Returns { field: messageKey } for every problem. An empty object means the report is valid. */
export function validateDraft(draft) {
  const errors = {}
  if (!CATEGORIES.includes(draft.category)) errors.category = 'errCategory'
  if (!LOCALITIES.some((l) => l.id === draft.localityId)) errors.localityId = 'errLocality'
  else if (!draft.pin || !insideCity(draft.pin)) errors.localityId = 'errOutside'
  if (draft.landmark.trim().length < 3) errors.landmark = 'errLandmark'
  if (draft.description.trim().length < 10) errors.description = 'errDescription'
  if (!SEVERITIES.includes(draft.severity)) errors.severity = 'errSeverity'
  return errors
}

export function createComplaint(draft, existing, now = Date.now()) {
  const lastNumber = Math.max(1000, ...existing.map((c) => Number(c.id.split('-')[1])))
  const landmark = draft.landmark.trim()
  const description = draft.description.trim().slice(0, MAX_DESCRIPTION)
  return {
    id: `JBP-${lastNumber + 1}`,
    category: draft.category,
    severity: draft.severity,
    localityId: draft.localityId,
    lat: draft.pin.lat,
    lng: draft.pin.lng,
    // People write in one language, so both versions show the same text.
    landmark: { en: landmark, hi: landmark },
    description: { en: description, hi: description },
    photo: draft.photo,
    mine: true,
    simulated: false,
    history: [{ status: 'pending', at: now }],
  }
}

/** Adds a new status to a report's history. `extra` can hold the crew's pickup photo and note. */
export function withStatus(complaint, status, extra = {}, now = Date.now()) {
  if (statusOf(complaint) === status) return complaint
  return { ...complaint, history: [...complaint.history, { status, at: now, ...extra }] }
}

/** The newest pickup photo and note, if the report is resolved and the crew added one. */
export const proofOf = (complaint) => {
  const last = complaint.history.at(-1)
  return last.status === 'resolved' && (last.photo || last.note) ? last : null
}

/** True when a citizen said the place was still dirty after it had been marked resolved. */
export const wasReopened = (complaint) => statusOf(complaint) !== 'resolved' && complaint.history.some((h) => h.reopened)
