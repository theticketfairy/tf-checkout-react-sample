import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

// Opt in only when port 4102 is free. The server is loopback-only and accepts
// only the fictional RSVP event and address; no real provider is contacted.
const enabled = process.env.TF_TEST_FIXTURE_SOCKET === '1'
const origin = 'http://127.0.0.1:4102'
const status = async () => (await (await fetch(`${origin}/api/__fixture/status`)).json()).data.attributes
const until = async (predicate) => {
  const deadline = Date.now() + 5000
  while (Date.now() < deadline) {
    try { const value = await status(); if (predicate(value)) return value } catch {}
    await new Promise(resolve => setTimeout(resolve, 30))
  }
  throw new Error('Fixture did not reach the expected socket state')
}
const withServer = async (run) => {
  const child = spawn(process.execPath, ['fixture/server.mjs'], {
    cwd: process.cwd(),
    env: { ...process.env, TF_SAMPLE_FIXTURE_RSVP: '1', TF_SAMPLE_FIXTURE_HOLD_RSVP: '1' },
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  try {
    await Promise.race([
      new Promise((resolve, reject) => {
        child.stdout.once('data', resolve)
        child.once('exit', () => reject(new Error('Fixture could not own port 4102')))
        child.once('error', reject)
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Fixture did not start')), 5000)),
    ])
    await until(state => state.rsvpHoldEnabled === true)
    await run()
  } finally {
    if (child.exitCode === null) {
      child.kill('SIGTERM')
      await once(child, 'exit')
    }
  }
}
const startRsvp = () => {
  let request
  const response = new Promise((resolve) => {
    request = http.request(`${origin}/api/v1/event/1/send-rsvp-info`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
    }, result => {
      result.resume()
      result.on('end', () => resolve(result.statusCode))
    })
    request.on('error', () => resolve(null))
    request.end(JSON.stringify({ data: { email: 'demo@example.test' } }))
  })
  return { request, response }
}
const release = () => fetch(`${origin}/api/__fixture/release-rsvp`, { method: 'POST' })

test('RSVP hold requires an open client and finishes only after release', { skip: !enabled }, async () => {
  await withServer(async () => {
    const sent = startRsvp()
    await until(state => state.rsvpHeld === true)
    assert.equal((await release()).status, 200)
    assert.equal(await sent.response, 200)
    const final = await until(state => state.rsvpResponseFinished === true)
    assert.equal(final.rsvpResponseOpenAtRelease, true)
    assert.equal(final.rsvpResponseClosedBeforeRelease, false)
    assert.equal(final.rsvpAttempts, 1)
  })
  await withServer(async () => {
    const sent = startRsvp()
    await until(state => state.rsvpHeld === true)
    sent.request.destroy()
    await sent.response
    await until(state => state.rsvpResponseClosedBeforeRelease === true)
    assert.equal((await release()).status, 409)
    const final = await status()
    assert.equal(final.rsvpResponseOpenAtRelease, false)
    assert.equal(final.rsvpResponseReleased, false)
    assert.equal(final.rsvpResponseFinished, false)
  })
})
