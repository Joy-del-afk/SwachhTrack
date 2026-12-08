import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createComplaint, insideCity, localityForPin, statusOf, validateDraft } from '../src/complaints.js'
import { LOCALITIES, seedComplaints } from '../src/data.js'

const good = {
  category: 'overflowing', severity: 'high', localityId: 'wright', pin: { lat: 23.1636, lng: 79.9251 },
  landmark: 'Near the market', description: 'The bin has been full for two days.', photo: null,
}

test('a complete report is valid', () => assert.deepEqual(validateDraft(good), {}))

test('an empty report names every missing field', () => {
  const errors = validateDraft({ category: '', severity: '', localityId: '', pin: null, landmark: ' ', description: '', photo: null })
  assert.deepEqual(Object.keys(errors).sort(), ['category', 'description', 'landmark', 'localityId', 'severity'])
})

test('a pin outside Jabalpur is refused', () =>
  assert.equal(validateDraft({ ...good, pin: { lat: 23.2599, lng: 77.4126 } }).localityId, 'errOutside'))

test('new reports start pending with the next number', () => {
  const made = createComplaint(good, seedComplaints())
  assert.equal(made.id, `JBP-${1001 + seedComplaints().length}`)
  assert.equal(statusOf(made), 'pending')
  assert.equal(createComplaint(good, [made]).id, `JBP-${1002 + seedComplaints().length}`)
  assert.equal(createComplaint(good, []).id, 'JBP-1001')
})

test('moving the pin only changes the locality when it goes far away', () => {
  assert.equal(localityForPin({ lat: 23.1636, lng: 79.9251 }, 'napier'), 'napier')
  assert.equal(localityForPin({ lat: 23.2081, lng: 79.9508 }, 'napier'), 'adhartal')
  assert.equal(localityForPin({ lat: 23.1092, lng: 79.9252 }, ''), 'gwarighat')
})

test('demo data is inside the city, labelled simulated and in time order', () => {
  assert.ok(LOCALITIES.every(insideCity))
  for (const c of seedComplaints()) {
    assert.ok(c.simulated && insideCity(c), c.id)
    assert.ok(c.history.every((h, i) => i === 0 || h.at > c.history[i - 1].at), c.id)
  }
})
