import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { findItems, ITEMS, kindChances, readGuess, STREAMS } from '../src/waste.js'

test('every item has a kind, two names and a unique id', () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length)
  assert.ok(ITEMS.every((i) => STREAMS.includes(i.stream) && i.en && i.hi))
})

test('finds items in English, Hindi and everyday words', () => {
  assert.equal(findItems('batt')[0].id, 'battery')
  assert.equal(findItems('दवाई')[0].id, 'medicine')
  assert.equal(findItems('kela')[0].id, 'peels')
  assert.deepEqual(findItems('zzz'), [])
  assert.deepEqual(findItems('  '), [])
})

test('photo chances add up to 1 and follow the weights', () => {
  // Two kinds, two numbers each, plus a starting value.
  const chances = kindChances([1, 0], ['glass', 'plastic'], [0, 5, 0, 2, 0, 0])
  assert.equal(chances[0].kind, 'plastic')
  assert.ok(Math.abs(chances[0].score + chances[1].score - 1) < 1e-9)
  assert.ok(Math.abs(chances[0].score - 1 / (1 + Math.exp(-2))) < 1e-9)
})

test('the photo model stays silent when it is not sure', () => {
  assert.deepEqual(readGuess([{ kind: 'glass', score: 0.4 }, { kind: 'plastic', score: 0.3 }]), [])
  const guess = readGuess([{ kind: 'plastic', score: 0.7 }, { kind: 'glass', score: 0.2 }, { kind: 'metal', score: 0.1 }])
  assert.deepEqual(guess.map((g) => g.kind), ['plastic', 'glass'])
  const all = JSON.parse(readFileSync(new URL('../src/assets/waste-photo-model.json', import.meta.url))).kinds
  for (const kind of all) assert.ok(readGuess([{ kind, score: 1 }])[0].items.every(Boolean), kind)
})
