import assert from 'node:assert/strict'
import test from 'node:test'
import { isFreshRoutedFixture, isRoutedFixtureLocation } from '../src/utils/routed-fixture.mjs'

test('routed simulation starts only at its exact loopback origin and path', () => {
  assert.equal(isRoutedFixtureLocation(new URL('http://127.0.0.1:4102/fixture/routed/')), true)
  for (const url of [
    'https://www.ticketfairy.com/fixture/routed/',
    'http://localhost:4102/fixture/routed/',
    'http://127.0.0.1:4102/events/fixture-festival/',
    'http://127.0.0.1:3002/fixture/routed/',
  ]) assert.equal(isRoutedFixtureLocation(new URL(url)), false)
})

test('routed simulation requires a fresh unmodified fixture state', () => {
  const fresh = { quantity: 0, orderCreated: false, completed: false, orderAttempts: 0, completions: 0 }
  assert.equal(isFreshRoutedFixture(fresh), true)
  for (const state of [null, {}, { ...fresh, catalogPreviewEnabled: true },
    { ...fresh, quantity: 1 }, { ...fresh, orderAttempts: 1 }, { ...fresh, completed: true }])
    assert.equal(isFreshRoutedFixture(state), false)
})
