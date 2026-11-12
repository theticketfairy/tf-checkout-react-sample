import React, { useEffect, useState } from 'react'

const allowedOrigin = 'http://127.0.0.1:4102'

export default function RsvpFixturePage() {
  const [sdk, setSdk] = useState(null)
  const [error, setError] = useState('')
  const [enabled, setEnabled] = useState(false)
  const [eventId, setEventId] = useState(1)
  useEffect(() => {
    let active = true
    if (window.location.origin !== allowedOrigin) {
      setError('Open this fixture through the local proxy.')
      return () => { active = false }
    }
    setEventId(new URLSearchParams(window.location.search).get('uncertain') === '1' ? 2 : 1)
    import('tf-checkout-react').then((candidate) => {
      if (!active) return
      if (candidate.isConfigured()) throw new Error('Reload for a fresh fixture session.')
      candidate.configureCheckout({
        baseUrl: '', clientId: 'fixture', clientSecret: '', cookieAuth: false,
        withCredentials: false, storage: candidate.createMemoryStorage(),
      })
      setSdk(candidate)
    }).catch(() => { if (active) setError('The fixture SDK could not be loaded.') })
    return () => { active = false }
  }, [])

  return <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 720, margin: '2rem auto', padding: '0 1rem' }}>
    <h1>Local RSVP simulation</h1>
    <p>This fictional event never sends an email. Use only <strong>demo@example.test</strong>.</p>
    {error ? <p role="alert">{error}</p> : !sdk ? <p role="status">Getting the fixture ready…</p> : <>
      <button type="button" onClick={() => setEnabled((value) => !value)}>
        {enabled ? 'Hide simulated RSVP' : 'Show simulated RSVP'}
      </button>
      {sdk.RsvpContainer ? <sdk.RsvpContainer eventId={eventId} showSection={enabled} /> :
        <p role="alert">This simulation requires the RSVP SDK candidate.</p>}
    </>}
  </main>
}

export const Head = () => <title>Local RSVP simulation</title>
