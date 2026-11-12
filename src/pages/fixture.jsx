import React, { useEffect, useState } from 'react'

const allowedOrigin = 'http://127.0.0.1:4102'

// The local proxy constrains subresources and returns only fixture API data.
// It is not a browser navigation or operating-system network firewall.
export default function FixturePage() {
  const [runtime, setRuntime] = useState(null)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [layout, setLayout] = useState('embedded')
  const [requirePrivacy, setRequirePrivacy] = useState(false)
  const [holderExercise, setHolderExercise] = useState(false)
  const [ownerExercise, setOwnerExercise] = useState(false)
  const [currencyExercise, setCurrencyExercise] = useState(false)
  const [fixtureOwner, setFixtureOwner] = useState('A')
  const [switchingOwner, setSwitchingOwner] = useState(false)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    let active = true
    if (window.location.origin !== allowedOrigin) {
      setError('Open this page through the local fixture server at ' + allowedOrigin + '/fixture/.')
      return () => { active = false }
    }
    setHolderExercise(new URLSearchParams(window.location.search).get('holders') === '1')
    setOwnerExercise(new URLSearchParams(window.location.search).get('owners') === '1')
    setCurrencyExercise(new URLSearchParams(window.location.search).get('currency') === '1')
    Promise.all([import('tf-checkout-react'), import('@tanstack/react-query')])
      .then(([sdk, query]) => {
        if (!active) return
        if (sdk.isConfigured()) throw new Error('Reload the fixture to start with a fresh SDK session.')
        const storage = sdk.createMemoryStorage()
        sdk.configureCheckout({
          baseUrl: '',
          clientId: 'fixture',
          clientSecret: '',
          cookieAuth: false,
          withCredentials: false,
          storage,
        })
        setRuntime({
          sdk,
          Provider: query.QueryClientProvider,
          client: new query.QueryClient({ defaultOptions: { queries: { retry: false } } }),
          storage,
        })
      })
      .catch(() => { if (active) setError('The SDK could not be loaded. Reload to start a fresh fixture session.') })
    return () => { active = false }
  }, [])

  const complete = (order) => {
    if (order?.free === true) setResult({ free: true })
    else setError('Unexpected non-free fixture result. The simulation has stopped.')
  }

  let checkout = <p role="status">Preparing the local fixture...</p>
  if (error) checkout = <p role="alert">{error}</p>
  else if (result) checkout = <section role="status">
    <h2>Simulation complete</h2>
    <p>No payment was taken and no real ticket was issued. Reload to select another layout.</p>
  </section>
  else if (runtime && !started) checkout = <form onSubmit={(event) => { event.preventDefault(); setStarted(true) }}>
    <label htmlFor="fixture-layout">Choose a sample layout</label>{' '}
    <select id="fixture-layout" value={layout} onChange={(event) => setLayout(event.target.value)}>
      <option value="embedded">Embedded checkout</option>
      <option value="single" disabled={!runtime.sdk.SinglePageCheckout}>Single page{!runtime.sdk.SinglePageCheckout ? ' (SDK update required)' : ''}</option>
      <option value="steps" disabled={!runtime.sdk.ProgressiveCheckout}>Step by step{!runtime.sdk.ProgressiveCheckout ? ' (SDK update required)' : ''}</option>
      <option value="accordion" disabled={!runtime.sdk.AccordionCheckout}>Accordion{!runtime.sdk.AccordionCheckout ? ' (SDK update required)' : ''}</option>
    </select>{' '}
    <label><input type="checkbox" checked={requirePrivacy && layout !== 'embedded'} disabled={layout === 'embedded'} onChange={(event) => setRequirePrivacy(event.target.checked)} /> Require a simulated privacy acknowledgement (new layouts)</label>{' '}
    <button type="submit">Start simulation</button>
  </form>
  else if (runtime) {
    const { sdk, Provider, client } = runtime
    const Layout = {
      embedded: sdk.EmbeddedCheckout,
      single: sdk.SinglePageCheckout,
      steps: sdk.ProgressiveCheckout,
      accordion: sdk.AccordionCheckout,
    }[layout]
    checkout = typeof Layout !== 'function' ?
      <p role="alert">This ready-made layout requires the forthcoming SDK update.</p> :
      <Provider client={client}>
        <Layout
          eventId="1"
          auth={false}
          readAttributionFromUrl={false}
          initialCurrency={currencyExercise ? 'EUR' : undefined}
          collectTicketHolders={holderExercise}
          collectHolderContact={false}
          requireEmailConfirmation={false}
          confirmationMode="redirect"
          privacyPolicy={requirePrivacy && layout !== 'embedded' ? { brandName: 'Fixture Festival', url: '/fixture/privacy' } : undefined}
          onComplete={complete}
        />
      </Provider>
  }
  return <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '2rem auto', padding: '0 1rem' }}>
    <h1>Local checkout simulation</h1>
    <p>This is a fictional free event. The local server cannot create a real order or connect to a payment provider.</p>
    <p>Use only <strong>Demo Buyer</strong> and <strong>demo@example.test</strong>; do not enter a phone number, address, real personal information or card details.</p>
    {holderExercise && <p>For this holder exercise, start with Demo Buyer, then change the buyer's first name to Sample after editing the ticket selection.</p>}
    {ownerExercise && runtime && <section aria-label="Fixture session controls">
      <p>Fictional session {fixtureOwner} is selected.</p>
      <button type="button" disabled={switchingOwner} onClick={async () => {
        const next = fixtureOwner === 'A' ? 'B' : 'A'
        setSwitchingOwner(true)
        try {
          if (currencyExercise) {
            const response = await fetch('/api/__fixture/currency-owner', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ owner: next }),
            })
            if (!response.ok) throw new Error('Fixture session change failed')
          }
          runtime.storage.setItem('tf_auth_guest_token', 'fixture-guest-session-' + next)
          setFixtureOwner(next)
        } catch {
          setError('The simulated session could not be changed. Reload the fixture to try again.')
        } finally {
          setSwitchingOwner(false)
        }
      }}>Switch fictional session</button>
    </section>}
    {checkout}
  </main>
}

export const Head = () => <title>Local checkout simulation</title>
