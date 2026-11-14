import { configurePreviewSdk } from './preview-runtime.mjs'

// Browser-only initialization. A rejected load must not permanently poison
// the cached promise; configuration is still performed at most once on success.
let runtimePromise

export function getCheckoutRuntime(config) {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('The checkout requires a browser.'))
  }
  if (!runtimePromise) {
    runtimePromise = Promise.all([
      import('tf-checkout-react'),
      import('@tanstack/react-query'),
    ]).then(([sdk, query]) => {
      // The sample's currently enabled event view is read-only. Give it a
      // fresh guest-only authority instead of adopting an ambient browser or
      // previously stored buyer session. This runtime is not a durable cart.
      configurePreviewSdk(sdk, config)
      return {
        supportsCheckout: false,
        sdk,
        EmbeddedCheckout: sdk.EmbeddedCheckout,
        ttf: sdk.ttf,
        QueryClientProvider: query.QueryClientProvider,
        queryClient: new query.QueryClient(),
      }
    }).catch((error) => {
      runtimePromise = undefined
      throw error
    })
  }
  return runtimePromise
}
