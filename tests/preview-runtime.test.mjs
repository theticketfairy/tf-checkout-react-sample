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
