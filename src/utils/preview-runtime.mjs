// A read-only preview must not adopt another SDK user's browser session or
// replace an SDK configuration already owned by another mounted flow.
export function assertPreviewFixture(config, { fixture = false, location } = {}) {
  // The opt-in local harness uses the normal event page and same-origin API.
  // Fail closed if a fixture build is opened anywhere else or for another event.
  if (fixture) {
    const params = new URLSearchParams(location?.search ?? '')
    if (location?.origin !== 'http://127.0.0.1:4102' ||
        location?.pathname?.replace(/\/+$/, '') !== '/events/fixture-festival' ||
        params.getAll('eventId').length !== 1 || params.get('eventId') !== '1' ||
        config.environment !== 'DEV' || config.clientId !== 'fixture' ||
        config.eventId !== '1' || config.eventSlug !== 'fixture-festival')
      throw new Error('The catalog fixture is restricted to its local event.')
  }
}

export function configurePreviewSdk(sdk, config, options = {}) {
  assertPreviewFixture(config, options)
  if (sdk.isConfigured()) throw new Error('The SDK already has a session owner.')
  sdk.configureCheckout({
    env: config.environment,
    ...(options.fixture ? { baseUrl: '' } : {}),
    clientId: config.clientId,
    clientSecret: '',
    storage: sdk.createMemoryStorage(),
    cookieAuth: false,
    withCredentials: false,
  })
}
