import React, { useEffect, useState } from 'react'

const allowedOrigin = 'http://127.0.0.1:4102'

export default function RsvpFixturePage() {
  const [sdk, setSdk] = useState(null)
  const [error, setError] = useState('')
  const [enabled, setEnabled] = useState(false)
  const [eventId, setEventId] = useState(1)
  const [switchExercise, setSwitchExercise] = useState(false)
  const [sessionExercise, setSessionExercise] = useState(false)
  useEffect(() => {
    let active = true
    if (window.location.origin !== allowedOrigin) {
      setError('Open this fixture through the local proxy.')
      return () => { active = false }
    }
    setEventId(new URLSearchParams(window.location.search).get('uncertain') === '1' ? 2 : 1)
    setSwitchExercise(new URLSearchParams(window.location.search).get('switch') === '1')
    setSessionExercise(new URLSearchParams(window.location.search).get('session') === '1')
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
      {switchExercise && <section aria-label="Fictional event controls">
        <p>Showing fictional event {eventId}.</p>
        <button type="button" onClick={() => setEventId((value) => value === 1 ? 2 : 1)}>
          {eventId === 1 ? 'Switch to other event' : 'Return to first event'}
        </button>
      </section>}
      {sessionExercise && <button type="button" onClick={() => sdk.clearSession()}>
        Simulate a new session
      </button>}
      {sdk.RsvpContainer ? <sdk.RsvpContainer eventId={eventId} showSection={enabled} /> :
        <p role="alert">This simulation requires the RSVP SDK candidate.</p>}
    </>}
  </main>
}

export const Head = () => <title>Local RSVP simulation</title>
