import React, { useContext, useState } from 'react'
import { CheckoutRouteContext } from '../../components/CheckoutRouteBoundary'

export default function RoutedFixture() {
  const { beginFixture } = useContext(CheckoutRouteContext)
  const [state, setState] = useState('idle')
  const start = async () => {
    setState('starting')
    if (!await beginFixture()) setState('unavailable')
  }
  return <main style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 960, margin: '2rem auto', padding: '0 1rem' }}>
    <h1>Local routed checkout simulation</h1>
    <p>This fictional free checkout follows the sample's original event and billing URLs. No payment is taken and no real ticket is issued.</p>
    <p>Use only <strong>Demo Buyer</strong> and <strong>demo@example.test</strong>; do not enter real personal or payment information.</p>
    {state === 'unavailable' && <p role="alert">Start a fresh local fixture with the candidate SDK that exports ProgressiveCheckout, then reload this page. The published SDK does not yet include this layout.</p>}
    <button type="button" disabled={state === 'starting'} onClick={start}>
      {state === 'starting' ? 'Preparing simulation...' : 'Start routed simulation'}
    </button>
  </main>
}

export const Head = () => <title>Local routed checkout simulation</title>
