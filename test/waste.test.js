import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findItems, ITEMS, itemsFromGuesses, STREAMS } from '../src/waste.js'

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

test('photo guesses are added up for each item, and weak guesses are dropped', () => {
  const found = itemsFromGuesses([{ name: 'pop bottle', score: 0.3 }, { name: 'water bottle', score: 0.3 }, { name: 'banana', score: 0.2 }, { name: 'tabby', score: 0.1 }])
  assert.deepEqual(found.map((f) => f.item.id), ['bottle', 'peels'])
  assert.deepEqual(itemsFromGuesses([{ name: 'banana', score: 0.05 }]), [])
})
