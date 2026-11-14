import React, { createContext, useCallback, useEffect, useRef, useState } from 'react'
import { navigate } from 'gatsby'
import Layout from './Layout'
import { claimCheckoutGuard, readCheckoutGuard } from '../utils/checkout-guard.mjs'
import { checkoutPathForStep, checkoutStepForLocation } from '../utils/checkout-routes.mjs'
import { allowsTestCheckout, matchesEventInfo } from '../utils/sample-config.mjs'
import { ROUTED_CHECKOUT_RELEASE_QUALIFIED } from '../utils/release-capabilities'
import { isFreshRoutedFixture, isRoutedFixtureLocation } from '../utils/routed-fixture.mjs'

export const CheckoutRouteContext = createContext({ begin: () => false, beginFixture: async () => false })

const fixtureEvent = { eventId: '1', eventSlug: 'fixture-festival' }
const atRoutedFixture = () => typeof window !== 'undefined' && isRoutedFixtureLocation(window.location)

// Gatsby's wrapPageElement keeps this wrapper mounted between client-side page
// changes. The SDK component below must keep the same owner and query client.
export default function CheckoutRouteBoundary({ children, location }) {
  const [active, setActive] = useState(null)
  const [completion, setCompletion] = useState(null)
  const activeRef = useRef(null)
  const completionRef = useRef(false)
  const currentStep = useRef('tickets')
  const locationRef = useRef(location)
  const mounted = useRef(false)
  const fixtureStarting = useRef(false)
  locationRef.current = location

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const begin = useCallback(({ runtime, config, info }) => {
    if (!ROUTED_CHECKOUT_RELEASE_QUALIFIED || activeRef.current ||
        !allowsTestCheckout(config) || !runtime?.supportsCheckout ||
        !runtime || typeof runtime.sdk?.ProgressiveCheckout !== 'function' ||
        !matchesEventInfo(config, info) ||
        checkoutStepForLocation(locationRef.current, config) !== 'tickets') return false
    let storage
    try { storage = window.localStorage } catch { storage = null }
    if (readCheckoutGuard(storage) !== 'clear' || !claimCheckoutGuard(storage)) return false
    const owner = { runtime, config }
    currentStep.current = 'tickets'
    completionRef.current = false
    activeRef.current = owner
    setActive(owner)
    return true
  }, [])

  // This path exists only for the loopback simulator. It does not relax the
  // release gate above or accept a caller-supplied SDK, host, buyer or event.
  const beginFixture = useCallback(async () => {
    if (!atRoutedFixture() || activeRef.current || fixtureStarting.current) return false
    fixtureStarting.current = true
    try {
      const response = await fetch('/api/__fixture/status', { redirect: 'error' })
      if (!response.ok) return false
      const { data: { attributes: state } = {} } = await response.json()
      if (!isFreshRoutedFixture(state)) return false
      const [sdk, query] = await Promise.all([import('tf-checkout-react'), import('@tanstack/react-query')])
      if (!mounted.current || !atRoutedFixture() || activeRef.current || sdk.isConfigured() ||
          typeof sdk.ProgressiveCheckout !== 'function') return false
      sdk.configureCheckout({
        baseUrl: '', clientId: 'fixture', clientSecret: '',
        storage: sdk.createMemoryStorage(), cookieAuth: false, withCredentials: false,
      })
      const owner = {
        fixture: true,
        config: fixtureEvent,
        runtime: {
          sdk, QueryClientProvider: query.QueryClientProvider,
          queryClient: new query.QueryClient({ defaultOptions: { queries: { retry: false } } }),
        },
      }
      currentStep.current = 'tickets'
      completionRef.current = false
      activeRef.current = owner
      setActive(owner)
      void navigate(checkoutPathForStep('tickets', owner.config), { replace: true })
      return true
    } catch {
      return false
    } finally {
      fixtureStarting.current = false
    }
  }, [])

  const stepChanged = useCallback((step) => {
    const owner = activeRef.current
    if (!mounted.current || !owner || completionRef.current) return
    const target = checkoutPathForStep(step, owner.config)
    const current = checkoutStepForLocation(locationRef.current, owner.config)
    if (!target || current === null || current === 'complete') return
    currentStep.current = step
    if (current !== step) void navigate(target)
  }, [])

  const stepRejected = useCallback((_requested, current) => {
    const owner = activeRef.current
    if (!mounted.current || !owner || completionRef.current) return
    const target = checkoutPathForStep(current, owner.config)
    if (target) {
      currentStep.current = current
      void navigate(target, { replace: true })
    }
  }, [])

  useEffect(() => {
    if (!active) return
    const current = checkoutStepForLocation(location, active.config)
    if ((completionRef.current && current === 'complete') ||
        (!completionRef.current && current !== null && current !== 'complete')) return
    const target = checkoutPathForStep(completionRef.current ? 'complete' : currentStep.current, active.config)
    if (target) void navigate(target, { replace: true })
  }, [active, location, completion])

  const value = { begin, beginFixture }
  if (!active) {
    return <CheckoutRouteContext.Provider value={value}>{children}</CheckoutRouteContext.Provider>
  }
  const { sdk, QueryClientProvider, queryClient } = active.runtime
  const ProgressiveCheckout = sdk.ProgressiveCheckout
  const routeStep = checkoutStepForLocation(location, active.config)
  const requestedStep = routeStep && routeStep !== 'complete' ? routeStep : currentStep.current
  const complete = (result) => {
    if (!mounted.current || activeRef.current !== active ||
        checkoutStepForLocation(locationRef.current, active.config) === null) return
    completionRef.current = true
    setCompletion(active.fixture && result?.free !== true ? { fixtureError: true } : (result || {}))
    void navigate(checkoutPathForStep('complete', active.config), { replace: true })
  }

  return <CheckoutRouteContext.Provider value={value}>
    <Layout>
      {completion && active.fixture && <section role={completion.fixtureError ? 'alert' : 'status'}>
        <h1>{completion.fixtureError ? 'Simulation stopped' : 'Simulation complete'}</h1>
        <p>{completion.fixtureError
          ? 'The fixture returned an unexpected result. No real ticket was issued.'
          : 'No payment was taken and no real ticket was issued.'}</p>
      </section>}
      {completion && !active.fixture && <section role="status">
        <h1>Check your order</h1>
        <p>Check the order with Ticket Fairy before making another purchase. This sample cannot confirm settlement or ticket issuance.</p>
        {completion.pending && <p>Payment may still be pending.</p>}
        {completion.needIdVerification && <p>Identity verification may be required.</p>}
        {completion.pendingVoucherUrl && <p>A voucher may be required; this sample cannot deliver it.</p>}
      </section>}
      <div hidden={Boolean(completion)}>
        <QueryClientProvider client={queryClient}>
          <ProgressiveCheckout
            eventId={active.config.eventId}
            requestedStep={requestedStep}
            onStepChange={stepChanged}
            onStepRequestRejected={stepRejected}
            confirmationMode="redirect"
            onComplete={complete}
            {...(active.fixture ? {
              auth: false, readAttributionFromUrl: false, collectTicketHolders: false,
              collectHolderContact: false, requireEmailConfirmation: false,
            } : {})}
          />
        </QueryClientProvider>
      </div>
    </Layout>
  </CheckoutRouteContext.Provider>
}
