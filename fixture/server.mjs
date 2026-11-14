// Loopback-only simulator and Gatsby development proxy. No upstream API proxy.
import http from 'node:http'
import { fixtureRoute, newFixtureState, observeBundleAttempt, observeOrderAttempt, observeRsvpAttempt } from './router.mjs'
import {
  FIXTURE_HOST as host, FIXTURE_PORT as port, FIXTURE_ORIGIN as origin,
  FIXTURE_CSP as csp, validFixtureRequest, isFixtureEndpoint, localGatsbyRedirect,
  cleanGatsbyResponseHeaders,
} from './boundary.mjs'

const fixture = newFixtureState({
  withAddOn: process.env.TF_SAMPLE_FIXTURE_ADDON === '1',
  withConsentCheck: process.env.TF_SAMPLE_FIXTURE_CONSENT === '1',
  withHolderCheck: process.env.TF_SAMPLE_FIXTURE_HOLDERS === '1',
  withOwnerCheck: process.env.TF_SAMPLE_FIXTURE_OWNER === '1',
  withCurrencyCheck: process.env.TF_SAMPLE_FIXTURE_CURRENCY === '1',
  withBundleCheck: process.env.TF_SAMPLE_FIXTURE_BUNDLE === '1',
  withOrderHold: process.env.TF_SAMPLE_FIXTURE_HOLD_ORDER === '1',
  withRsvp: process.env.TF_SAMPLE_FIXTURE_RSVP === '1',
  withRsvpHold: process.env.TF_SAMPLE_FIXTURE_HOLD_RSVP === '1',
  withCatalogPreview: process.env.TF_SAMPLE_FIXTURE_CATALOG === '1',
  withCatalogFailure: process.env.TF_SAMPLE_FIXTURE_CATALOG_FAIL_FIRST === '1',
  withCatalogWrongSlug: process.env.TF_SAMPLE_FIXTURE_CATALOG_WRONG_SLUG_FIRST === '1',
})
const holdAddOn = process.env.TF_SAMPLE_FIXTURE_HOLD_ADDON === '1'
let releaseHeldAddOn = null
let releaseHeldOrder = null
let releaseHeldRsvp = null

function waitForRsvpRelease(response) {
  return new Promise((resolve) => {
    fixture.rsvpHeld = true
    const timer = setTimeout(() => {
      releaseHeldRsvp = null
      fixture.rsvpHeld = false
      resolve(false)
    }, 90000)
    releaseHeldRsvp = () => {
      clearTimeout(timer)
      releaseHeldRsvp = null
      fixture.rsvpHeld = false
      if (response.destroyed || response.writableEnded) {
        fixture.rsvpResponseClosedBeforeRelease = true
        resolve(false)
        return false
      }
      fixture.rsvpResponseOpenAtRelease = true
      fixture.rsvpResponseReleased = true
      resolve(true)
      return true
    }
  })
}

function waitForAddOnRelease() {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      releaseHeldAddOn = null
      resolve(false)
    }, 90000)
    releaseHeldAddOn = () => {
      clearTimeout(timer)
      releaseHeldAddOn = null
      resolve(true)
    }
  })
}

function waitForOrderRelease() {
  return new Promise((resolve) => {
    fixture.orderHeld = true
    const timer = setTimeout(() => {
      releaseHeldOrder = null
      fixture.orderHeld = false
      resolve(false)
    }, 240000)
    releaseHeldOrder = () => {
      clearTimeout(timer)
      releaseHeldOrder = null
      fixture.orderHeld = false
      fixture.orderResponseReleased = true
      resolve(true)
    }
  })
}

const headers = {
  'Content-Security-Policy': csp,
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}
function reply(res, status, body, includeGuest = true) {
  res.writeHead(status, {
    ...headers,
    'Content-Type': 'application/json',
    ...(includeGuest && { 'Authorization-Guest': fixture.currencyCheckEnabled
      ? 'fixture-guest-session-' + fixture.currencyOwner
      : 'fixture-guest-0000000000000001' }),
  })
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.setEncoding('utf8')
    req.on('data', (chunk) => {
      data += chunk
      if (data.length > 16384) { reject(new Error('Request too large')); req.destroy() }
    })
    req.on('end', () => {
      if (!data || !String(req.headers['content-type'] || '').includes('json')) return resolve(null)
      try { resolve(JSON.parse(data)) } catch { reject(new Error('Invalid request')) }
    })
    req.on('error', reject)
  })
}

function proxyGatsby(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    reply(res, 404, { error: true, message: 'Not available in the fixture.' })
    return
  }
  const upstream = http.request({
    hostname: host, port: 3002, path: req.url, method: req.method,
    headers: { host: host + ':3002', accept: req.headers.accept || '*/*' },
  }, (response) => {
    const location = response.headers.location
    if (location) {
      const redirect = localGatsbyRedirect(location)
      if (!redirect) {
        response.resume()
        reply(res, 502, { error: true, message: 'External redirect blocked.' })
        return
      }
      response.headers.location = redirect
    }
    res.writeHead(response.statusCode || 502, {
      ...cleanGatsbyResponseHeaders(response.headers), ...headers,
    })
    response.pipe(res)
  })
  upstream.on('error', () => {
    if (!res.headersSent) reply(res, 503, { error: true, message: 'Start Gatsby on 127.0.0.1:3002 first.' })
    else res.destroy()
  })
  upstream.end()
}

const server = http.createServer(async (req, res) => {
  // Reject DNS rebinding, cross-origin requests and absolute-form proxy targets.
  if (!validFixtureRequest(req.headers.host, req.headers.origin, req.url)) {
    reply(res, 403, { error: true, message: 'Local fixture only.' })
    return
  }
  let url
  try { url = new URL(req.url, origin) } catch {
    reply(res, 400, { error: true, message: 'Invalid request.' })
    return
  }
  const isFixture = isFixtureEndpoint(url.pathname)
  if (!isFixture) { proxyGatsby(req, res); return }
  const observedAttempt = req.method === 'POST' &&
    url.pathname.replace(/\/+$/, '') === '/api/v1/on-checkout'
    ? observeOrderAttempt(fixture, req.headers['authorization-guest']) : undefined
  const observedBundleAttempt = req.method === 'POST' &&
    url.pathname.replace(/\/+$/, '') === '/api/v1/event/1/bundles/purchase'
    ? observeBundleAttempt(fixture) : undefined
  const observedRsvpAttempt = req.method === 'POST' &&
    /^\/api\/v1\/event\/[12]\/send-rsvp-info\/?$/.test(url.pathname)
    ? observeRsvpAttempt(fixture) : undefined
  try {
    if (req.method === 'POST' && url.pathname === '/api/__fixture/release-rsvp') {
      if (!fixture.rsvpHoldEnabled || !releaseHeldRsvp) {
        reply(res, 409, { error: true, message: 'No simulated RSVP response is held.' })
        return
      }
      if (!releaseHeldRsvp()) {
        reply(res, 409, { error: true, message: 'The simulated RSVP connection closed before release.' })
        return
      }
      reply(res, 200, { released: true })
      return
    }
    if (req.method === 'POST' && url.pathname === '/api/__fixture/release-add-on') {
      if (!holdAddOn || !releaseHeldAddOn) {
        reply(res, 409, { error: true, message: 'No simulated add-on save is held.' })
        return
      }
      releaseHeldAddOn()
      reply(res, 200, { released: true })
      return
    }
    if (req.method === 'POST' && url.pathname === '/api/__fixture/release-order') {
      if (!fixture.orderHoldEnabled || !releaseHeldOrder) {
        reply(res, 409, { error: true, message: 'No simulated order response is held.' })
        return
      }
      releaseHeldOrder()
      reply(res, 200, { released: true })
      return
    }
    const body = req.method === 'POST' ? await readBody(req) : null
    const result = fixtureRoute(req.method || '', url.pathname, body, fixture, observedAttempt, observedBundleAttempt, observedRsvpAttempt)
    if (!result) { reply(res, 404, { error: true, message: 'Unknown fixture route.' }); return }
    const holdRsvpResponse = fixture.rsvpHoldEnabled && observedRsvpAttempt &&
      url.pathname.replace(/\/+$/, '') === '/api/v1/event/1/send-rsvp-info' && result.status === 200
    if (holdRsvpResponse) {
      if (releaseHeldRsvp) {
        reply(res, 409, { error: true, message: 'A simulated RSVP response is already held.' })
        return
      }
      if (res.destroyed) {
        fixture.rsvpResponseClosed = true
        fixture.rsvpResponseClosedBeforeRelease = true
      } else res.once('close', () => {
        fixture.rsvpResponseClosed = true
        if (!fixture.rsvpResponseReleased) fixture.rsvpResponseClosedBeforeRelease = true
      })
      if (!await waitForRsvpRelease(res)) {
        if (!res.destroyed) reply(res, 504, { error: true, message: 'The simulated RSVP response timed out.' }, false)
        return
      }
      res.on('finish', () => { fixture.rsvpResponseFinished = true })
    }
    const holdOrderResponse = fixture.orderHoldEnabled && observedAttempt && result.status === 200
    if (holdOrderResponse) {
      if (releaseHeldOrder) {
        reply(res, 409, { error: true, message: 'A simulated order response is already held.' })
        return
      }
      if (res.destroyed) fixture.orderResponseClosed = true
      else res.once('close', () => { fixture.orderResponseClosed = true })
      if (!await waitForOrderRelease()) {
        reply(res, 504, { error: true, message: 'The simulated order response timed out.' }, false)
        return
      }
      res.on('finish', () => { fixture.orderResponseFinished = true })
    }
    if (result.delayMs && holdAddOn) {
      if (!await waitForAddOnRelease()) {
        result.cancel?.()
        reply(res, 504, { error: true, message: 'The simulated add-on save timed out.' })
        return
      }
    } else if (result.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, result.delayMs))
    }
    result.complete?.()
    if (holdRsvpResponse && res.destroyed) return
    reply(res, result.status, result.body, !holdOrderResponse && !holdRsvpResponse)
  } catch {
    if (!res.headersSent && !res.destroyed) reply(res, 400, { error: true, message: 'Invalid fixture request.' })
  }
})
server.listen(port, host, () => {
  process.stdout.write('Local fixture: ' + origin + '/fixture/\n')
})
