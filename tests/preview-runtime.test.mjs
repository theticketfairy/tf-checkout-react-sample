import test from 'node:test'
import assert from 'node:assert/strict'
import { configurePreviewSdk } from '../src/utils/preview-runtime.mjs'

test('uses a new isolated memory session with browser cookies and account auth disabled', () => {
  const storage = {}
  let captured
  const sdk = {
    isConfigured: () => false,
    createMemoryStorage: () => storage,
    configureCheckout: (options) => { captured = options },
  }
  configurePreviewSdk(sdk, { environment: 'STAG', clientId: 'public-client' })
  assert.deepEqual(captured, {
    env: 'STAG', clientId: 'public-client', clientSecret: '', storage,
    cookieAuth: false, withCredentials: false,
  })
})

test('does not replace an already configured SDK session', () => {
  let touched = false
  const sdk = {
    isConfigured: () => true,
    createMemoryStorage: () => { touched = true },
    configureCheckout: () => { touched = true },
  }
  assert.throws(() => configurePreviewSdk(sdk, {}), /already has a session owner/)
  assert.equal(touched, false)
})

test('local catalog fixture can never send its event reads to a real host', () => {
  const config = { environment: 'DEV', clientId: 'fixture', eventId: '1', eventSlug: 'fixture-festival' }
  let captured
  const sdk = { isConfigured: () => false, createMemoryStorage: () => ({}), configureCheckout: (value) => { captured = value } }
  const valid = new URL('http://127.0.0.1:4102/events/fixture-festival/?eventId=1')
  configurePreviewSdk(sdk, config, { fixture: true, location: valid })
  assert.equal(captured.baseUrl, '')
  for (const [location, nextConfig] of [
    [new URL('https://www.ticketfairy.com/events/fixture-festival/?eventId=1'), config],
    [new URL('http://127.0.0.1:4102/events/other/?eventId=1'), config],
    [new URL('http://127.0.0.1:4102/events/fixture-festival/?eventId=1&eventId=2'), config],
    [valid, { ...config, eventId: '2' }],
    [valid, { ...config, clientId: 'real-client' }],
  ]) assert.throws(() => configurePreviewSdk(sdk, nextConfig, { fixture: true, location }), /restricted/)
})
