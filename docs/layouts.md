# Ready-made checkout layouts

The sample demonstrates complete layouts exported by the SDK. A host using
`EmbeddedCheckout` does not have to assemble ticket selection, buyer details,
waivers and payment sections itself.

Beta.31 currently exports `EmbeddedCheckout` for a complete event checkout and
`ResumedCheckout` for a cart already created in the same session. The
`SinglePageCheckout`, `ProgressiveCheckout` and `AccordionCheckout` exports are
being prepared in an SDK draft; they are **not** in the published beta.31
package. The local simulator detects whether each export exists and disables
unavailable options.

## Embed the checkout on an event page

First configure the SDK once in the browser with your registered public client
ID and chosen environment. Do not put a confidential client secret in browser
code. Create one React Query client for the application. Then render the event's
numeric ID as a string:

**Do not use this example for real buyers or live or test payments yet.** It
illustrates the beta.31 component API. The ambient-cookie buyer identity
boundary and authoritative payment recovery are still unresolved, so this
sample keeps real checkout disabled. Use the fictional loopback fixture until
those requirements are qualified.

```jsx
import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { configureCheckout, EmbeddedCheckout } from 'tf-checkout-react'

configureCheckout({
  env: 'STAG',
  clientId: 'YOUR_PUBLIC_CLIENT_ID',
  clientSecret: '',
  cookieAuth: true,
})
const queryClient = new QueryClient()

export function EventCheckout({ eventId }) {
  const [result, setResult] = useState(null)
  return (
    <QueryClientProvider client={queryClient}>
      {result ? (
        <p role="status">Check your order status before making another purchase.</p>
      ) : (
        <EmbeddedCheckout
          eventId={String(eventId)}
          confirmationMode="redirect"
          onComplete={setResult}
        />
      )}
    </QueryClientProvider>
  )
}
```

The host must connect the result to an authoritative order-status and recovery
service; the message above is only a neutral placeholder. `onComplete` alone
does not prove settlement or ticket issuance. See the README's
[payment and return handling](../README.md#payment-and-return-handling).
`EmbeddedCheckout` owns its checkout provider; supply the React Query provider,
but do not add another checkout provider around it. In an SSR framework such as
Gatsby, configure and mount it only in the browser. This sample's
[`src/pages/fixture.jsx`](../src/pages/fixture.jsx) shows a working browser-only
setup with a fictional free event and memory storage.

## Preview the upcoming layouts

The following is a **source-candidate example**, not an import available from
published beta.31. It illustrates how the new layouts can be selected without
manually wiring individual checkout sections. Use the fictional local fixture
until the SDK release and payment-recovery checks are complete. The beta.31
cookie-based setup above is not a supported setup for these draft layouts:
their reservation guard cannot establish ownership of ambient browser cookies
or the default unobservable storage adapter.

The local fixture uses an isolated, in-memory session and only fictional API
responses. Its setup is shown below to make the preview reproducible; it is not
a production account or payment configuration:

```jsx
import { configureCheckout, createMemoryStorage } from 'tf-checkout-react'

configureCheckout({
  baseUrl: '', // Only when served through this sample's local fixture proxy.
  clientId: 'fixture',
  clientSecret: '',
  storage: createMemoryStorage(),
  cookieAuth: false,
  withCredentials: false,
})
```

Memory storage is lost on reload. Do not substitute it for a qualified durable
session or recovery design for real customers. The candidate's default browser
setup, account ownership and payment recovery remain release gates.

```jsx
import {
  SinglePageCheckout,
  ProgressiveCheckout,
  AccordionCheckout,
} from 'tf-checkout-react'

const layouts = {
  single: SinglePageCheckout,
  steps: ProgressiveCheckout,
  accordion: AccordionCheckout,
}

export function PreviewCheckout({ eventId, layout, onOrderResult }) {
  const Layout = layouts[layout]
  if (!Layout) return <p>Choose an available checkout layout.</p>

  return (
    <Layout
      eventId={String(eventId)}
      confirmationMode="redirect"
      onComplete={onOrderResult}
    />
  )
}
```

Mount this under a React Query provider and the fictional fixture setup shown
above. Choose a layout before checkout starts and keep its provider
mounted during the cart and payment flow. `onOrderResult` must lead to a
buyer-authorized order-status check; it is not a paid-receipt callback.

| Layout | Buyer experience |
| --- | --- |
| `SinglePageCheckout` | Select tickets, then see buyer details and payment together. |
| `ProgressiveCheckout` | Select tickets, enter buyer details and continue to payment in steps. |
| `AccordionCheckout` | Select tickets, then expand buyer details, add-ons and waivers as needed. |

The draft waits for add-on changes to finish before payment. It also accepts a
required `privacyPolicy` separately from optional marketing labels; that
acknowledgement is currently an in-memory gate rather than a durable server
record. See the source candidate's layout guide for its full proposed props.
After a new SDK release includes these exports, update this sample's dependency
and documentation together and verify the exact published package.

## Original routes

The 1.x sample split ticket selection, billing, payment and confirmation over
`/events/[slug]` and `/billing/*`. The existing beta.31 `onViewChange` reports
only `tickets`, `seats` and `checkout`, so it cannot map billing and payment
to separate URL states. A guarded step navigation contract is being evaluated
in the SDK; its props, Back/Edit behavior and availability are not yet fixed.
The checkout owner must remain mounted during client-side navigation. A full
reload or direct link must not be represented as a resumed cart until an
authoritative recovery contract exists.

`ResumedCheckout` accepts an already-created current-session cart. It does not
create a resale cart. See [account and resale](account-and-resale.md).

All layouts require the durable payment-status and recovery work listed in the
README before live payment. The [published beta.31 guide](https://www.npmjs.com/package/tf-checkout-react/v/2.0.0-beta.31)
describes the currently available components. Do not copy unreleased exports
into an integration until a new SDK release includes them.
