// Deliberately tiny, in-memory free-order fixture. It has no outbound I/O.
const envelope = (attributes) => ({ data: { attributes } })
const ok = (attributes) => ({ status: 200, body: envelope(attributes) })
const reject = (status, message) => ({ status, body: { error: true, message } })
const pathWithoutTrailingSlash = (path) => path.replace(/\/+$/, '') || '/'
const ticketId = 'fixture-free-ticket'
// Kept apart from the order status so existing fixture scenarios remain stable.
const unavailableAccommodationReads = new WeakMap()

export function newFixtureState({ withAddOn = false, withConsentCheck = false, withHolderCheck = false, withOwnerCheck = false, withCurrencyCheck = false, withBundleCheck = false, withOrderHold = false, withRsvp = false, withRsvpHold = false, withCatalogPreview = false, withCatalogFailure = false, withCatalogWrongSlug = false } = {}) {
  const state = { quantity: 0, orderCreated: false, completed: false, orderAttempts: 0, completions: 0 }
  if (withAddOn) Object.assign(state, {
    addOnEnabled: true, addOnQuantity: 0, addOnPending: false,
    orderAddOnQuantity: null, earlyOrderAttempts: 0,
  })
  if (withConsentCheck) state.consentCheckEnabled = true
  if (withHolderCheck || withOwnerCheck) state.cartReservations = 0
  if (withHolderCheck) Object.assign(state, { holderCheckEnabled: true, holderMatchesUpdatedBuyer: null })
  if (withOwnerCheck) state.ownerCheckEnabled = true
  if (withCurrencyCheck) Object.assign(state, {
    currencyCheckEnabled: true, currencyOwner: 'A', currencyCode: 'USD', currencyRequests: [],
  })
  if (withBundleCheck) Object.assign(state, { bundleCheckEnabled: true, bundlePurchaseAttempts: 0 })
  if (withOrderHold) Object.assign(state, {
    orderHoldEnabled: true, orderHeld: false, orderGuest: null,
    orderResponseReleased: false, orderResponseFinished: false, orderResponseClosed: false,
    orderReviewAttempts: 0, freeCompletionAttempts: 0,
  })
  if (withRsvp) Object.assign(state, { rsvpFixture: true, rsvpReads: 0, rsvpAttempts: 0, rsvpConfirmed: 0, rsvpUncertain: 0 })
  if (withRsvp && withRsvpHold) Object.assign(state, { rsvpHoldEnabled: true, rsvpHeld: false, rsvpResponseReleased: false, rsvpResponseFinished: false, rsvpResponseClosed: false, rsvpResponseClosedBeforeRelease: false, rsvpResponseOpenAtRelease: false })
  if (withCatalogPreview) Object.assign(state, {
    catalogPreviewEnabled: true, catalogReads: 0, catalogFailureEnabled: withCatalogFailure,
    eventReads: 0, wrongSlugFirstEnabled: withCatalogWrongSlug,
  })
  return state
}

// The HTTP server calls this on receipt, before waiting for a request body.
// Direct fixture tests use the same observation inside fixtureRoute.
export function observeOrderAttempt(state, guestHeader) {
  state.orderAttempts += 1
  let guest = null
  if (state.orderHoldEnabled) {
    if (guestHeader === 'fixture-guest-session-A') guest = 'A'
    if (guestHeader === 'fixture-guest-session-B') guest = 'B'
    state.orderGuest = guest
  }
  const pendingAtEntry = Boolean(state.addOnEnabled && state.addOnPending)
  if (pendingAtEntry) state.earlyOrderAttempts += 1
  return { pendingAtEntry, guest }
}

// Count attempts before parsing, but never retain buyer details or create an order.
export function observeBundleAttempt(state) {
  if (!state.bundleCheckEnabled) return false
  state.bundlePurchaseAttempts += 1
  return true
}

export function observeRsvpAttempt(state) {
  if (!state.rsvpFixture) return false
  state.rsvpAttempts += 1
  return true
}

// Body data is inspected only to reject non-fixture buyer details; it is never
// logged, returned or stored. Production and provider routes are never proxied.
export function fixtureRoute(method, rawPath, body, state, observedAttempt, observedBundleAttempt, observedRsvpAttempt) {
  const path = pathWithoutTrailingSlash(rawPath)
  // This mode is read-only even if another page or script tries an order.
  if (state.catalogPreviewEnabled) {
    if (method === 'GET' && path === '/api/__fixture/status') return ok({ ...state })
    if (method === 'GET' && path === '/api/v1/event/1') {
      state.eventReads += 1
      const slug = state.wrongSlugFirstEnabled && state.eventReads === 1 ? 'wrong-event' : 'fixture-festival'
      return ok({ name: 'Fixture Festival (simulation)', slug, isTimeSlotEvent: false })
    }
    if (method === 'GET' && path === '/api/v1/event/1/tickets') {
      state.catalogReads += 1
      if (state.catalogFailureEnabled && state.catalogReads === 1)
        return reject(503, 'The simulated catalog is temporarily unavailable.')
      return ok({ tickets: {
        one: { id: 'fictional-one', displayName: 'Front &amp;amp; Friends', groupName: 'Tickets', salesStarted: true, maxQuantity: 4 },
        held: { id: 'fictional-held', displayName: 'Temporarily held', salesStarted: true, soldOut: false, maxQuantity: 0 },
        two: { id: 'fictional-two', displayName: 'Balcony', salesStarted: true, soldOut: true },
        hidden: { id: 0, displayName: '', salesStarted: false },
      } })
    }
    if (method === 'POST' && path === '/api/v1/on-checkout' && !observedAttempt)
      observeOrderAttempt(state)
    return reject(403, 'Only the fictional read-only catalog is available.')
  }
  // With baseUrl: '', beta.28's Axios transport resolves this root-looking URL
  // under /api; retain the direct spelling too for an explicit host proxy.
  if (method === 'POST' &&
      (path === '/api/ajax/contact-email' || path === '/ajax/contact-email')) {
    return { status: 200, body: { exists: 0 } }
  }
  if (!path.startsWith('/api/')) return null
  // Synthetic counters make it possible to verify the journey independently of
  // the rendered confirmation. No buyer data or real order exists here.
  if (method === 'GET' && path === '/api/__fixture/status') return ok({ ...state })
  if (method === 'GET' && path === '/api/__fixture/accommodation-status')
    return ok({ unavailableReads: unavailableAccommodationReads.get(state) ?? 0 })
  // This event does not sell accommodation. Legacy returns 404 for the
  // disabled event flag; the SDK treats that status as no accommodation.
  if (method === 'GET' && path === '/api/v1/event/1/extras/accommodation') {
    unavailableAccommodationReads.set(state, (unavailableAccommodationReads.get(state) ?? 0) + 1)
    return reject(404, 'Accommodation is not available for this event.')
  }
  if (method === 'POST' && path === '/api/__fixture/currency-owner' && state.currencyCheckEnabled) {
    if (!['A', 'B'].includes(body?.owner)) return reject(422, 'Unknown simulated session.')
    state.currencyOwner = body.owner
    state.currencyCode = 'USD'
    return ok({ owner: state.currencyOwner })
  }
  if (method === 'GET' && path === '/api/v1/event/1') {
    if (state.rsvpFixture) state.rsvpReads += 1
    return ok({
      name: 'Fixture Festival (simulation)', slug: 'fixture-festival',
      currency: { currency: state.currencyCode || 'USD', symbol: '$', decimal_places: 2 },
      allowMultipleTicketTypePurchases: false,
    })
  }
  if (method === 'GET' && path === '/api/v1/event/2' && state.rsvpFixture) {
    state.rsvpReads += 1
    return ok({ name: 'Fictional RSVP event', slug: 'fixture-rsvp' })
  }
  if (method === 'POST' && /^\/api\/v1\/event\/[12]\/send-rsvp-info$/.test(path) && state.rsvpFixture) {
    if (!observedRsvpAttempt) observeRsvpAttempt(state)
    if (!body || typeof body !== 'object' || Object.keys(body).join() !== 'data' ||
        !body.data || Object.keys(body.data).join() !== 'email' ||
        body.data.email !== 'demo@example.test')
      return reject(422, 'Use only the displayed fictional email address.')
    if (path.includes('/event/2/')) {
      state.rsvpUncertain += 1
      return reject(503, 'The simulated RSVP response was interrupted.')
    }
    if (state.rsvpConfirmed) return reject(403, 'RSVP already created.')
    state.rsvpConfirmed += 1
    return { status: 200, body: { success: true, error: false, message: 'Your RSVP is confirmed. Please check your email.', status: 200 } }
  }
  if (method === 'GET' && path === '/api/v1/event/1/tickets') {
    return ok({
      ...(state.bundleCheckEnabled ? { bundles: [{
        id: 'fixture-bundle', name: 'Simulated weekend bundle', price: 0,
        currency: state.currencyCode || 'USD', min_qty: 1, max_qty: 1,
        holder_names: 'required',
        components: [{ type: 'ticket_type', name: 'Simulated ticket', quantity: 1, referenceId: '1' }],
      }] } : {}),
      tickets: {
        [ticketId]: {
          id: ticketId, selectionKey: 'event:1:ticket:1', isRegularTicket: true,
          displayName: 'Simulated free ticket', optionName: 'fixture-ticket-type',
          price: 0, basePrice: 0, priceCurrency: state.currencyCode || 'USD', priceSymbol: '$',
          feeIncluded: true, salesStarted: true, salesEnded: false,
          soldOut: false, minQuantity: 1, maxQuantity: 4, multiplier: 1,
          allowDirectPurchase: true,
        },
      },
    })
  }
  if (method === 'POST' && path === '/api/v1/event/1/bundles/purchase' && state.bundleCheckEnabled) {
    if (!observedBundleAttempt) observeBundleAttempt(state)
    return reject(403, 'The local fixture cannot create a bundle order.')
  }
  if (method === 'POST' && path === '/api/v1/event/1/sdk-session') {
    return ok({
      guestToken: state.currencyCheckEnabled
        ? 'fixture-guest-session-' + state.currencyOwner
        : 'fixture-guest-0000000000000001',
      seatGrant: 'sdk-seat1.' + (Math.floor(Date.now() / 1000) + 1200) + '.' + 'a'.repeat(64),
      expiresAt: Date.now() + 1200000,
    })
  }
  if (method === 'GET' && path === '/api/v1/event/1/sdk/auth/profile') {
    return ok({ authenticated: false, twoFactorRequired: false, smsAvailable: false, profile: null })
  }
  if (method === 'POST' && path === '/api/v1/event/1/currency') {
    if (state.currencyCheckEnabled) {
      const requested = body?.data?.attributes?.currency
      if (requested !== undefined && !['USD', 'EUR'].includes(requested))
        return reject(422, 'Unknown simulated currency.')
      if (requested) state.currencyCode = requested
      state.currencyRequests.push({ owner: state.currencyOwner, code: requested ?? null })
      return ok({ currency: state.currencyCode, symbol: '$', default: 'USD', available: [
        { code: 'USD', name: 'US dollar' }, { code: 'EUR', name: 'Euro' },
      ] })
    }
    return ok({ currency: 'USD', symbol: '$', default: 'USD', available: [] })
  }
  if (method === 'POST' && path === '/api/v1/event/1/add-to-cart') {
    const attributes = body?.data?.attributes
    const lines = attributes?.ticket_types
    const ids = lines && typeof lines === 'object' ? Object.keys(lines) : []
    const qty = Number(lines?.[ticketId]?.quantity)
    if (ids.length !== 1 || ids[0] !== ticketId || !Number.isInteger(qty) || qty < 1 || qty > 4) {
      return reject(422, 'Choose one to four simulated tickets.')
    }
    state.quantity = qty
    if (state.holderCheckEnabled || state.ownerCheckEnabled) state.cartReservations += 1
    state.orderCreated = false
    state.completed = false
    return ok({ names_required: Boolean(state.holderCheckEnabled) })
  }
  if (method === 'GET' && path === '/api/v1/cart') {
    if (!state.quantity) return reject(409, 'No simulated cart exists.')
    return ok({ expiresAt: 600, payment: { gateway: 'stripe_payment_intents' } })
  }
  if (method === 'POST' && path === '/api/v1/checkout') {
    if (!state.quantity) return reject(409, 'No simulated cart exists.')
    const response = ok({
      cart_price_breakdown: {
        total: 0, total_add_ons: 0, currency: { currency: 'USD', symbol: '$' },
        tickets_price_breakdown: [{
          ticket_type_id: '1', ticket_type_name: 'Simulated free ticket',
          quantity: state.quantity, price_per_ticket: '0.00', total_price: 0,
        }],
      },
    })
    if (!state.addOnEnabled) return response
    const addOns = body?.data?.attributes?.add_ons ?? {}
    if (typeof addOns !== 'object' || Array.isArray(addOns)) {
      return reject(422, 'Choose at most one simulated add-on.')
    }
    const ids = Object.keys(addOns)
    const quantity = Number(addOns['901'] ?? 0)
    if (ids.some((id) => id !== '901') || ![0, 1].includes(quantity)) {
      return reject(422, 'Choose at most one simulated add-on.')
    }
    if (state.addOnPending) return reject(409, 'The simulated add-on is still saving.')
    if (quantity === state.addOnQuantity) return response
    state.addOnPending = true
    return {
      ...response,
      delayMs: 1200,
      complete: () => {
        state.addOnQuantity = quantity
        state.addOnPending = false
      },
      cancel: () => { state.addOnPending = false },
    }
  }
  if (method === 'GET' && path === '/api/v1/checkout-configs') return ok({ names_required: Boolean(state.holderCheckEnabled), free_ticket: true, hide_phone_field: true })
  if (method === 'GET' && path === '/api/v1/event/1/custom_fields') return ok([])
  if (method === 'GET' && path === '/api/v1/event/1/add-ons') return ok({
    add_ons: state.addOnEnabled ? [{
      id: '901', attributes: {
        id: '901', name: 'Souvenir pin', price: 0, currency: 'USD',
        active: true, stock: null, maxQuantity: 1,
      },
    }] : [],
  })
  if (method === 'GET' && path === '/api/v1/event/1/conditions') return ok([])
  if (method === 'GET' && path === '/api/v1/event/1/waiver') return ok({ waiver: null })
  if (method === 'GET' && path === '/api/countries/list') {
    return { status: 200, body: { data: [{ id: 1, name: 'United States', code: 'US' }] } }
  }
  if (method === 'GET' && path === '/api/countries/1/states') {
    return { status: 200, body: { data: {} } }
  }
  if (method === 'POST' && path === '/api/v1/on-checkout') {
    const { pendingAtEntry, guest } = observedAttempt ?? observeOrderAttempt(state)
    if (state.orderHoldEnabled && !guest) return reject(422, 'Use a fictional fixture session.')
    const a = body?.data?.attributes
    const expectedFirstName = state.holderCheckEnabled ? 'Sample' : 'Demo'
    if (!state.quantity || !a || a.first_name !== expectedFirstName || a.last_name !== 'Buyer' ||
      a.email !== 'demo@example.test' || a.confirm_email !== 'demo@example.test' ||
      a.phone || a.street_address || a.city || a.zip) {
      return reject(422, 'Use only the displayed fictional buyer details and no address or phone.')
    }
    if (state.holderCheckEnabled) {
      const holders = a.ticket_holders
      const holder = Array.isArray(holders) && holders.length === 1 ? holders[0] : null
      const allowedKeys = ['first_name', 'last_name', 'email', 'phone', 'ticket_type_id']
      const matches = holder && typeof holder === 'object' && !Array.isArray(holder) &&
        Object.keys(holder).every((key) => allowedKeys.includes(key)) &&
        holder.first_name === 'Sample' && holder.last_name === 'Buyer' &&
        holder.email === 'demo@example.test' && !holder.phone
      if (!matches) return reject(422, 'The simulated holder must match the updated fictional buyer.')
      state.holderMatchesUpdatedBuyer = true
    }
    if (state.addOnEnabled) {
      const orderAddOns = a.add_ons ?? {}
      if (typeof orderAddOns !== 'object' || Array.isArray(orderAddOns) ||
          Object.keys(orderAddOns).some((id) => id !== '901')) {
        return reject(422, 'Choose at most one simulated add-on.')
      }
      const orderQuantity = Number(orderAddOns['901'] ?? 0)
      if (![0, 1].includes(orderQuantity)) {
        return reject(422, 'Choose at most one simulated add-on.')
      }
      if (pendingAtEntry || state.addOnPending || orderQuantity !== state.addOnQuantity) {
        if (!pendingAtEntry) state.earlyOrderAttempts += 1
        return reject(409, 'The simulated add-on must be saved before ordering.')
      }
      state.orderAddOnQuantity = orderQuantity
    }
    // Record only the synthetic boolean, never buyer fields. This is an oracle
    // for checking privacy acknowledgement does not silently opt in marketing.
    if (state.consentCheckEnabled)
      state.orderTtfOptIn = typeof a.ttf_opt_in === 'boolean' ? a.ttf_opt_in : null
    state.orderCreated = true
    return ok({ hash: 'fixture-order', total: '0', pay_now: '0', status: 'pending' })
  }
  if (method === 'GET' && path === '/api/v1/order/fixture-order/review') {
    if (state.orderHoldEnabled) state.orderReviewAttempts += 1
    if (!state.orderCreated) return reject(409, 'No simulated order exists.')
    return ok({ order_details: { id: 1, total: '0', currency: 'USD' }, payment_method: {} })
  }
  if (method === 'POST' && path === '/api/v1/order/fixture-order/complete_free_registration') {
    if (state.orderHoldEnabled) state.freeCompletionAttempts += 1
    if (!state.orderCreated) return reject(409, 'No simulated order exists.')
    state.completed = true
    state.completions += 1
    return ok({
      needIdVerification: false,
      order_details: { order_hash: 'fixture-order', need_id_verification: false },
    })
  }
  return reject(404, 'This route is not implemented by the local fixture.')
}
