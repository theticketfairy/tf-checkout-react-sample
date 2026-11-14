import test from 'node:test'
import assert from 'node:assert/strict'
import { fixtureRoute, newFixtureState, observeBundleAttempt, observeOrderAttempt, observeRsvpAttempt } from '../fixture/router.mjs'

const order = { data: { attributes: {
  first_name: 'Demo', last_name: 'Buyer', email: 'demo@example.test',
  confirm_email: 'demo@example.test',
} } }
const cart = { data: { attributes: {
  ticket_types: { 'fixture-free-ticket': { quantity: 1 } },
} } }

test('the optional catalog fixture counts reads without creating a cart or order', () => {
  const state = newFixtureState({ withCatalogPreview: true, withCatalogFailure: true, withCatalogWrongSlug: true })
  assert.equal(fixtureRoute('GET', '/api/v1/event/1', null, state).body.data.attributes.slug, 'wrong-event')
  assert.equal(fixtureRoute('GET', '/api/v1/event/1', null, state).body.data.attributes.slug, 'fixture-festival')
  assert.equal(state.eventReads, 2)
  assert.equal(fixtureRoute('GET', '/api/v1/event/1/tickets', null, state).status, 503)
  const response = fixtureRoute('GET', '/api/v1/event/1/tickets', null, state)
  assert.equal(response.status, 200)
  assert.equal(state.catalogReads, 2)
  assert.equal(response.body.data.attributes.tickets.one.displayName, 'Front &amp;amp; Friends')
  assert.equal(response.body.data.attributes.tickets.held.maxQuantity, 0)
  assert.equal(state.quantity, 0)
  assert.equal(state.orderAttempts, 0)
  assert.equal(state.completed, false)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/add-to-cart', cart, state).status, 403)
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout', order, state).status, 403)
  assert.equal(state.orderAttempts, 1)
  assert.equal(state.quantity, 0)
  assert.equal(state.orderCreated, false)
})

test('the opt-in RSVP fixture accepts only the fictional email and records attempts', () => {
  const state = newFixtureState({ withRsvp: true })
  assert.equal(fixtureRoute('GET', '/api/v1/event/1', null, state).status, 200)
  assert.equal(state.rsvpReads, 1)
  const observed = observeRsvpAttempt(state)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/send-rsvp-info', { data: { email: 'demo@example.test' } }, state, undefined, undefined, observed).status, 200)
  assert.equal(state.rsvpAttempts, 1)
  assert.equal(state.rsvpConfirmed, 1)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/send-rsvp-info', { data: { email: 'demo@example.test' } }, state).status, 403)
  assert.equal(fixtureRoute('POST', '/api/v1/event/2/send-rsvp-info', { data: { email: 'demo@example.test' } }, state).status, 503)
  assert.equal(fixtureRoute('POST', '/api/v1/event/2/send-rsvp-info', { data: { email: 'other@example.invalid' } }, state).status, 422)
  assert.equal(state.rsvpAttempts, 4)
  assert.equal(state.rsvpUncertain, 1)
  assert.equal(JSON.stringify(state).includes('example.'), false)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/send-rsvp-info', { data: { email: 'demo@example.test' } }, newFixtureState()).status, 404)
  const held = newFixtureState({ withRsvp: true, withRsvpHold: true })
  assert.equal(held.rsvpHoldEnabled, true)
  assert.equal(held.rsvpHeld, false)
  assert.equal(held.rsvpResponseReleased, false)
  assert.equal(held.rsvpResponseClosedBeforeRelease, false)
  assert.equal(held.rsvpResponseOpenAtRelease, false)
})

test('only the simulated free event, cart and order can complete', () => {
  const state = newFixtureState()
  assert.equal(fixtureRoute('GET', '/api/v1/event/1', null, state).status, 200)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state).status, 200)
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout/', order, state).status, 200)
  const review = fixtureRoute('GET', '/api/v1/order/fixture-order/review', null, state)
  assert.equal(review.body.data.attributes.order_details.total, '0')
  const completion = fixtureRoute('POST', '/api/v1/order/fixture-order/complete_free_registration', null, state)
  assert.equal(completion.status, 200)
  assert.deepEqual(completion.body.data.attributes, {
    needIdVerification: false,
    order_details: { order_hash: 'fixture-order', need_id_verification: false },
  })
  assert.equal(state.completed, true)
  assert.deepEqual(fixtureRoute('GET', '/api/__fixture/status', null, state).body.data.attributes, {
    quantity: 1, orderCreated: true, completed: true, orderAttempts: 1, completions: 1,
  })
})

test('the fictional event explicitly reports accommodation unavailable and rejects provider routes', () => {
  const state = newFixtureState()
  const status = () => fixtureRoute('GET', '/api/__fixture/accommodation-status', null, state).body.data.attributes
  assert.deepEqual(status(), { unavailableReads: 0 })
  const response = fixtureRoute('GET', '/api/v1/event/1/extras/accommodation', null, state)
  assert.equal(response.status, 404)
  assert.equal(response.body.message, 'Accommodation is not available for this event.')
  assert.deepEqual(status(), { unavailableReads: 1 })
  for (const route of [
    '/api/payments/submit-payment/fixture-order',
    '/api/v1/order/fixture-order/stripe/confirm-redirect',
    '/api/stripe/fixture-order/confirm-installments',
  ]) assert.equal(fixtureRoute('POST', route, {}, state).status, 404)
  assert.equal(state.orderCreated, false)
  assert.equal(state.completed, false)
})

test('records only the fictional order marketing flag for consent checks', () => {
  for (const flag of [true, false]) {
    const state = newFixtureState({ withConsentCheck: true })
    fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
    const body = { data: { attributes: { ...order.data.attributes, ttf_opt_in: flag } } }
    assert.equal(fixtureRoute('POST', '/api/v1/on-checkout/', body, state).status, 200)
    assert.equal(state.orderTtfOptIn, flag)
    assert.equal(JSON.stringify(state).includes('demo@example.test'), false)
  }
})

test('the holder exercise accepts only the updated fictional buyer as holder', () => {
  const state = newFixtureState({ withHolderCheck: true })
  const reserved = fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  assert.equal(reserved.body.data.attributes.names_required, true)
  assert.equal(state.cartReservations, 1)
  assert.equal(fixtureRoute('GET', '/api/v1/checkout-configs', null, state).body.data.attributes.names_required, true)
  const attributes = {
    ...order.data.attributes,
    first_name: 'Sample',
    ticket_holders: [{ first_name: 'Demo', last_name: 'Buyer', email: 'demo@example.test' }],
  }
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout/', { data: { attributes } }, state).status, 422)
  assert.equal(state.holderMatchesUpdatedBuyer, null)
  attributes.ticket_holders[0].first_name = 'Sample'
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout/', { data: { attributes } }, state).status, 200)
  assert.equal(state.holderMatchesUpdatedBuyer, true)
  assert.equal(JSON.stringify(state).includes('demo@example.test'), false)
})

test('the session exercise counts reservations without storing buyer information', () => {
  const state = newFixtureState({ withOwnerCheck: true })
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  assert.equal(state.cartReservations, 2)
  assert.equal(state.ownerCheckEnabled, true)
  assert.equal(state.orderAttempts, 0)
  assert.equal(JSON.stringify(state).includes('demo@example.test'), false)
})

test('the held-order exercise records only the fictional guest and later requests', () => {
  const state = newFixtureState({ withOrderHold: true })
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  const attempted = observeOrderAttempt(state, 'fixture-guest-session-A')
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout/', order, state, attempted).status, 200)
  assert.equal(state.orderGuest, 'A')
  assert.equal(state.orderAttempts, 1)
  assert.equal(state.orderReviewAttempts, 0)
  assert.equal(state.freeCompletionAttempts, 0)
  assert.equal(JSON.stringify(state).includes('demo@example.test'), false)
  assert.equal(fixtureRoute('GET', '/api/v1/order/fixture-order/review', null, state).status, 200)
  assert.equal(fixtureRoute('POST', '/api/v1/order/fixture-order/complete_free_registration', null, state).status, 200)
  assert.equal(state.orderReviewAttempts, 1)
  assert.equal(state.freeCompletionAttempts, 1)

  const invalid = newFixtureState({ withOrderHold: true })
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, invalid)
  const unknown = observeOrderAttempt(invalid, 'not-a-fixture-session')
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout/', order, invalid, unknown).status, 422)
  assert.equal(invalid.orderCreated, false)
  assert.equal(invalid.orderGuest, null)
})

test('the currency exercise keeps fictional sessions separate', () => {
  const state = newFixtureState({ withCurrencyCheck: true })
  const change = (code) => fixtureRoute('POST', '/api/v1/event/1/currency', {
    data: { attributes: code ? { currency: code } : {} },
  }, state)
  assert.equal(change('EUR').body.data.attributes.currency, 'EUR')
  assert.equal(change('USD').body.data.attributes.currency, 'USD')
  assert.equal(fixtureRoute('POST', '/api/__fixture/currency-owner', { owner: 'B' }, state).status, 200)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/sdk-session', null, state).body.data.attributes.guestToken, 'fixture-guest-session-B')
  assert.equal(change('EUR').body.data.attributes.currency, 'EUR')
  assert.deepEqual(state.currencyRequests, [
    { owner: 'A', code: 'EUR' }, { owner: 'A', code: 'USD' }, { owner: 'B', code: 'EUR' },
  ])
  assert.equal(change('GBP').status, 422)
  assert.equal(fixtureRoute('POST', '/api/__fixture/currency-owner', { owner: 'other' }, state).status, 422)
  assert.equal(fixtureRoute('POST', '/api/__fixture/currency-owner', { owner: 'B' }, newFixtureState()).status, 404)
})

test('the optional bundle fixture counts and rejects purchase attempts without retaining buyer data', () => {
  const state = newFixtureState({ withBundleCheck: true })
  const catalog = fixtureRoute('GET', '/api/v1/event/1/tickets', null, state)
  assert.equal(catalog.body.data.attributes.bundles[0].name, 'Simulated weekend bundle')
  const preobserved = observeBundleAttempt(state)
  const result = fixtureRoute('POST', '/api/v1/event/1/bundles/purchase',
    { data: { email: 'demo@example.test' } }, state, undefined, preobserved)
  assert.equal(result.status, 403)
  assert.equal(state.bundlePurchaseAttempts, 1)
  assert.equal(JSON.stringify(state).includes('demo@example.test'), false)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/bundles/purchase', {}, state).status, 403)
  assert.equal(state.bundlePurchaseAttempts, 2)
  assert.equal(fixtureRoute('POST', '/api/v1/event/1/bundles/purchase', {}, newFixtureState()).status, 404)
})

test('rejects provider routes, real events, and order attempts before a cart', () => {
  const state = newFixtureState()
  for (const [method, path] of [
    ['GET', '/api/v1/event/55263'],
    ['POST', '/api/payments/submit-payment/fixture-order'],
    ['POST', '/api/v1/order/fixture-order/stripe/confirm-redirect'],
    ['POST', '/api/v1/order/fixture-order/complete_free_registration'],
  ]) assert.notEqual(fixtureRoute(method, path, null, state).status, 200)
  assert.notEqual(fixtureRoute('POST', '/api/v1/on-checkout/', order, state).status, 200)
})

test('accepts only fixture buyer details and does not store them', () => {
  const state = newFixtureState()
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  const bad = { data: { attributes: { ...order.data.attributes, email: 'someone@example.test' } } }
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout/', bad, state).status, 422)
  assert.equal(state.orderCreated, false)
  assert.deepEqual(Object.keys(state).sort(), ['completed', 'completions', 'orderAttempts', 'orderCreated', 'quantity'])
})

test('handles the actual same-origin SDK email lookup and rejects unsupported methods', () => {
  const state = newFixtureState()
  const lookup = fixtureRoute('POST', '/api/ajax/contact-email/', null, state)
  assert.equal(lookup.status, 200)
  assert.deepEqual(lookup.body, { exists: 0 })
  assert.equal(fixtureRoute('GET', '/api/ajax/contact-email/', null, state).status, 404)
  assert.equal(fixtureRoute('POST', '/ajax/contact-email/', null, state).status, 200)
})

test('the optional fixture add-on must be saved before it reaches the order', () => {
  const state = newFixtureState({ withAddOn: true })
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  const catalog = fixtureRoute('GET', '/api/v1/event/1/add-ons', null, state)
  assert.equal(catalog.body.data.attributes.add_ons[0].attributes.name, 'Souvenir pin')
  const save = fixtureRoute('POST', '/api/v1/checkout', {
    data: { attributes: { event_id: '1', add_ons: { 901: 1 } } },
  }, state)
  assert.equal(state.addOnPending, true)
  const orderWithAddOn = {
    data: { attributes: { ...order.data.attributes, add_ons: { 901: 1 } } },
  }
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout', orderWithAddOn, state).status, 409)
  save.complete()
  assert.equal(state.addOnPending, false)
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout', orderWithAddOn, state).status, 200)
  assert.equal(state.orderAddOnQuantity, 1)
  assert.equal(state.earlyOrderAttempts, 1)
})

test('the add-on fixture rejects unknown and malformed selections', () => {
  const state = newFixtureState({ withAddOn: true })
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  for (const add_ons of [{ 999: 1 }, { 901: 2 }, ['901'], '901']) {
    const body = { data: { attributes: { add_ons } } }
    assert.equal(fixtureRoute('POST', '/api/v1/checkout', body, state).status, 422)
    const purchase = { data: { attributes: { ...order.data.attributes, add_ons } } }
    assert.equal(fixtureRoute('POST', '/api/v1/on-checkout', purchase, state).status, 422)
  }
  assert.equal(state.orderAttempts, 4)
})

test('a timed-out simulated add-on save leaves its previous selection unchanged', () => {
  const state = newFixtureState({ withAddOn: true })
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  const save = fixtureRoute('POST', '/api/v1/checkout', {
    data: { attributes: { add_ons: { 901: 1 } } },
  }, state)
  save.cancel()
  assert.equal(state.addOnPending, false)
  assert.equal(state.addOnQuantity, 0)
})

test('counts an invalid-buyer order request while an add-on save is pending', () => {
  const state = newFixtureState({ withAddOn: true })
  fixtureRoute('POST', '/api/v1/event/1/add-to-cart/', cart, state)
  fixtureRoute('POST', '/api/v1/checkout', {
    data: { attributes: { add_ons: { 901: 1 } } },
  }, state)
  const bad = { data: { attributes: { ...order.data.attributes, email: 'invalid@example.test' } } }
  assert.equal(fixtureRoute('POST', '/api/v1/on-checkout', bad, state).status, 422)
  assert.equal(state.orderAttempts, 1)
  assert.equal(state.earlyOrderAttempts, 1)
  assert.equal(state.orderCreated, false)
  assert.equal(JSON.stringify(state).includes('invalid@example.test'), false)
})

test('observes a request before body parsing and does not count it twice', () => {
  const state = newFixtureState({ withAddOn: true })
  state.addOnPending = true
  const observed = observeOrderAttempt(state)
  assert.equal(state.orderAttempts, 1)
  assert.equal(state.earlyOrderAttempts, 1)
  state.addOnPending = false
  fixtureRoute('POST', '/api/v1/on-checkout', order, state, observed)
  assert.equal(state.orderAttempts, 1)
  assert.equal(state.earlyOrderAttempts, 1)
})
