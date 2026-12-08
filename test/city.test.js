import assert from 'node:assert/strict'
import { test } from 'node:test'
import { binLevel, cleanliness, passHours, perDay, usualHours } from '../src/city.js'
import { proofOf, statusOf, wasReopened, withStatus } from '../src/complaints.js'
import { seedBins, seedComplaints } from '../src/data.js'
import { doneToday, levelFor, logActivity, logConfirm, seedEco, totalPoints } from '../src/eco.js'

const NOW = new Date(2026, 11, 8, 12).getTime()

test('resolving the reports in a locality raises its score', () => {
  const before = seedComplaints(NOW)
  const after = before.map((c) => (c.localityId === 'shaktinagar' ? withStatus(c, 'resolved', {}, NOW) : c))
  const score = (list) => cleanliness(list, seedBins(), {}, NOW).find((p) => p.id === 'shaktinagar').score
  assert.ok(score(after) > score(before))
})

test('bins fill up and stop at 100', () => {
  const later = passHours(seedBins(), 200)
  assert.ok(later.every((b) => b.fill === 100 && binLevel(b.fill) === 'full'))
})

test('a report can be resolved with a photo and reopened by the citizen', () => {
  const report = seedComplaints(NOW)[0]
  const done = withStatus(report, 'resolved', { photo: 'data:x' }, NOW)
  assert.equal(proofOf(done).photo, 'data:x')
  const again = withStatus(done, 'pending', { reopened: true }, NOW + 1)
  assert.equal(statusOf(again), 'pending')
  assert.ok(wasReopened(again))
  assert.equal(proofOf(again), null)
})

test('daily counts and the usual clean-up time come from the reports', () => {
  const list = seedComplaints(NOW)
  const days = perDay(list, 14, NOW)
  assert.equal(days.length, 14)
  assert.equal(days.reduce((sum, d) => sum + d.sent, 0), list.filter((c) => c.history[0].at >= days[0].day).length)
  assert.ok(usualHours(list) > 0)
  assert.equal(usualHours([]), null)
})

test('an activity gives points once a day', () => {
  const start = seedEco(NOW)
  assert.equal(totalPoints(start), 340)
  const once = logActivity(start, 'separated', NOW)
  assert.equal(totalPoints(once), 350)
  assert.equal(logActivity(once, 'separated', NOW), once)
  assert.ok(doneToday(once, 'separated', NOW) && !doneToday(once, 'separated', NOW + 86_400_000))
  const confirmed = logConfirm(once, 'JBP-1', NOW)
  assert.equal(logConfirm(confirmed, 'JBP-1', NOW), confirmed)
  assert.equal(levelFor(340).next.from, 500)
  assert.equal(levelFor(5000).next, null)
})
