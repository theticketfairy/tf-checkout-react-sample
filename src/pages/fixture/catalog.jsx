import React, { useEffect, useState } from 'react'
import EventCatalog from '../../components/EventCatalog'

const allowedOrigin = 'http://127.0.0.1:4102'

export default function CatalogFixture() {
  const [state, setState] = useState({ kind: 'loading' })
  const [isTimeSlotEvent, setTimeSlotEvent] = useState(false)
  useEffect(() => {
    let active = true
    if (window.location.origin !== allowedOrigin) {
      setState({ kind: 'error' })
      return () => { active = false }
    }
    setTimeSlotEvent(new URLSearchParams(window.location.search).get('sessions') === '1')
    import('tf-checkout-react').then((sdk) => {
      if (!active) return
      if (sdk.isConfigured()) throw new Error('A fixture needs a fresh SDK session')
      sdk.configureCheckout({
        baseUrl: '', clientId: 'fixture', clientSecret: '',
        storage: sdk.createMemoryStorage(), cookieAuth: false, withCredentials: false,
      })
      setState({ kind: 'ready', sdk })
    }).catch(() => { if (active) setState({ kind: 'error' }) })
    return () => { active = false }
  }, [])
  return <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '2rem auto', padding: '0 1rem' }}>
    <h1>Local event catalog simulation</h1>
    <p>This fictional event does not create a cart or take a payment.</p>
    {state.kind === 'loading' && <p role="status">Preparing the local fixture...</p>}
    {state.kind === 'error' && <p role="alert">Open this page through the local fixture server at {allowedOrigin}.</p>}
    {state.kind === 'ready' && <EventCatalog eventId="1" sdk={state.sdk} isTimeSlotEvent={isTimeSlotEvent} />}
  </main>
}

export const Head = () => <title>Local event catalog simulation</title>
