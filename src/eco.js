// EcoPoints rules. No browser or React code here.

export const ACTIVITIES = [
  { id: 'separated', points: 10 },
  { id: 'plastic', points: 20 },
  { id: 'composted', points: 25 },
  { id: 'electronics', points: 40 },
]
export const CONFIRM_POINTS = 15

export const LEVELS = [
  { id: 'levelStarter', from: 0 },
  { id: 'levelRegular', from: 150 },
  { id: 'levelHelper', from: 300 },
  { id: 'levelChampion', from: 500 },
  { id: 'levelHero', from: 1000 },
]

// Demo accounts, all invented.
export const PEOPLE = [
  { name: ['Meera', 'मीरा'], points: 460 },
  { name: ['Arjun', 'अर्जुन'], points: 395 },
  { name: ['Farhan', 'फ़रहान'], points: 290 },
  { name: ['Kavya', 'काव्या'], points: 215 },
]

export const totalPoints = (eco) => eco.log.reduce((sum, entry) => sum + entry.points, 0)

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

export const doneToday = (eco, activity, now = Date.now()) => eco.log.some((e) => e.activity === activity && sameDay(e.at, now))

/** Each activity counts once a day, so points cannot be collected by pressing a button again and again. */
export function logActivity(eco, id, now = Date.now()) {
  const activity = ACTIVITIES.find((a) => a.id === id)
  if (!activity || doneToday(eco, id, now)) return eco
  return { ...eco, log: [{ activity: id, points: activity.points, at: now }, ...eco.log] }
}

/** Points for checking that a place is really clean, once for each report. */
export function logConfirm(eco, reportId, now = Date.now()) {
  if (eco.log.some((e) => e.reportId === reportId)) return eco
  return { ...eco, log: [{ activity: 'confirmed', reportId, points: CONFIRM_POINTS, at: now }, ...eco.log] }
}

export function levelFor(points) {
  const at = LEVELS.findLastIndex((l) => points >= l.from)
  return { level: LEVELS[at], next: LEVELS[at + 1] ?? null }
}

export function seedEco(now = Date.now()) {
  const day = 86_400_000
  return {
    home: 'wright',
    log: [['plastic', 20, 1], ['composted', 25, 1], ['separated', 10, 2], ['electronics', 40, 4], ['composted', 25, 5], ['plastic', 20, 7]]
      .map(([activity, points, days]) => ({ activity, points, at: now - days * day }))
      // Older activities are kept as one total.
      .concat({ activity: 'earlier', points: 200, at: now - 9 * day }),
  }
}
