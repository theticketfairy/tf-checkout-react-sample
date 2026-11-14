// A read-only preview must not adopt another SDK user's browser session or
// replace an SDK configuration already owned by another mounted flow.
export function configurePreviewSdk(sdk, config) {
  if (sdk.isConfigured()) throw new Error('The SDK already has a session owner.')
  sdk.configureCheckout({
    env: config.environment,
    clientId: config.clientId,
    clientSecret: '',
    storage: sdk.createMemoryStorage(),
    cookieAuth: false,
    withCredentials: false,
  })
}
