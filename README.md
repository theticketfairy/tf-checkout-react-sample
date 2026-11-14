# Ticket Fairy React checkout sample

This Gatsby sample is being migrated from the 1.x containers to the published
shared-core `tf-checkout-react@2.0.0-beta.31`. It demonstrates public browser
configuration, a read-only event ticket catalog, the current `EmbeddedCheckout`
wiring, and the route changes needed for a 2.x integration.

For a copy-and-paste checkout without a React integration, see the separate
[website embed guide](https://www.ticketfairy.com/guides/sell-tickets-on-your-own-website).
The website embed and this SDK sample have different setup and deployment
requirements.

**Real-event payment is deliberately disabled in this draft.** The localhost
fixture can render a simulated free checkout; it cannot charge or issue real
tickets. The earlier beta.28 evaluation found that a payment button could
remain available after an ambiguous result. Recovery across
a full-page return, reload or navigation has not been established here. The
sample also lacks durable authoritative order reconciliation. An origin-local
marker and a test-mode acknowledgement do not make a payment retry safe. Do not
enable this flow for live or test payments until the SDK, backend and host
recovery are qualified together.

The previous account, order and resale containers do not exist as drop-in 2.x
exports. Those routes stay unavailable while a known ambient-cookie buyer
isolation limitation is unresolved. See the practical integration guidance in
[account and resale](docs/account-and-resale.md),
[checkout layouts](docs/layouts.md) and the
[original route migration](docs/route-migration.md).

## Prerequisites

- Node.js 18 or newer and Yarn Classic 1.22.22. A clean beta.31 install and
  build passed with Node.js 20.20.2; the earlier beta.30 sample also built with
  Node.js 18.20.5.
- An accessible event with a numeric event ID and canonical URL slug. Verify
  both values through an authoritative event record. Payment tests also require
  an approved test event and independently verified merchant configuration.
- A registered **public browser SDK client ID** approved for your environment
  and host origin. Ask your Ticket Fairy integration contact.
- The applicable CORS, cookie, payment-provider and browser configuration for
  the deployment. An approved public client does not itself establish
  first-party account authority.

The production host may contain a Stripe-test event, but it may also take real
payments. Likewise, `DEV` or `STAG` alone does not prove that an event's
merchant is configured for test payments. All `GATSBY_` variables are embedded
in the browser bundle. Never put a client secret, Basic Authorization value,
account password or payment-provider secret in the sample, a Gatsby variable
or Git.

The React SDK bundles the shared checkout core. Do not install the private
`tf-checkout-shared` workspace package separately.

## Install and run

Install the pinned dependencies and start the sample:

```sh
yarn install --frozen-lockfile
cp .env.example .env.development
# Enter the public settings described below in .env.development.
yarn start
```

Open `http://localhost:3002/`. Gatsby reads `.env.development` for
`yarn start`; provide corresponding `.env.production` values or build-environment
variables for `yarn build`. Restart or rebuild after changing variables. Run
`yarn test:contracts` to check the sample configuration, guard and fixture router.

The lockfile installs and builds the current sample, and a fictional free
checkout has passed in Chromium. Yarn reports peer warnings from Gatsby and the
published SDK's seat-map dependency, whose declared React range stops at React
17. The sample uses React 18; this check does not qualify seated checkout.
Strict npm peer resolution also fails on the current graph. Resolve and verify
those dependencies before using this sample as a production integration. A
12 November 2026 Yarn audit still reported high-severity advisories in Gatsby's
transitive dependencies, including `sharp` and `webpack-dev-middleware`; those
findings still need to be assessed and resolved for the deployment. The
lockfile pins three targeted resolutions for `path-to-regexp`, `lodash` and
`immutable`. They replace versions requested by Gatsby or its tooling with
newer releases outside those packages' declared ranges, so test your build and
deployment before adopting the sample's dependency graph.

## Local fixtures

To try the read-only ticket catalog with fictional data, start Gatsby, then run
`TF_SAMPLE_FIXTURE_CATALOG=1 yarn fixture` in a separate terminal. Open
`http://127.0.0.1:4102/fixture/catalog/` and choose **View ticket types**. The
fixture counts catalog reads and creates no cart or order for this preview.
It does not qualify a real event, inventory or payment.

To exercise the normal configured event route with that same fictional catalog,
start Gatsby with these public fixture-only values:

```sh
GATSBY_TTF_CATALOG_FIXTURE=1 GATSBY_TTF_ENV=DEV \
  GATSBY_TTF_PUBLIC_CLIENT_ID=fixture GATSBY_TTF_TEST_EVENT_ID=1 \
  GATSBY_TTF_TEST_EVENT_SLUG=fixture-festival yarn start
```

In a second terminal start `TF_SAMPLE_FIXTURE_CATALOG=1 yarn fixture`, then open
`http://127.0.0.1:4102/events/fixture-festival/?eventId=1`. The fixture build
refuses to initialize this preview outside that exact loopback event. The SDK
uses the fixture origin rather than a Ticket Fairy host. To simulate a mismatched
first event slug or a failed first catalog read, start the fixture with
`TF_SAMPLE_FIXTURE_CATALOG_WRONG_SLUG_FIRST=1` or
`TF_SAMPLE_FIXTURE_CATALOG_FAIL_FIRST=1`, respectively.

The unpublished SDK RSVP form has a separate fictional fixture. Install the
candidate package locally, start Gatsby as below, then start the proxy with
`TF_SAMPLE_FIXTURE_RSVP=1 yarn fixture` and open
`http://127.0.0.1:4102/fixture/rsvp/`. The form starts hidden and accepts only
`demo@example.test`; no email is sent. Append `?uncertain=1` to simulate a
response that cannot confirm the RSVP. This is not an event-eligibility,
production delivery or durable-recovery test.

For the event-return regression, start the proxy with both
`TF_SAMPLE_FIXTURE_RSVP=1` and `TF_SAMPLE_FIXTURE_HOLD_RSVP=1`, and open
`/fixture/rsvp/?switch=1`. The proxy holds the first fictional RSVP response
until the local harness calls `POST /api/__fixture/release-rsvp`; the hold times
out after 90 seconds. This control is available only on the loopback proxy.

After a clean dependency resolution, start the Gatsby development server and
the fixture proxy in separate terminals:

```sh
yarn start
yarn fixture
```

Open `http://127.0.0.1:4102/fixture/`. The proxy binds only to loopback, sends
a restrictive content security policy, forwards all non-API/ajax GET and HEAD
requests to the local Gatsby server and answers a fixed set of mock API routes
itself. Unknown API and provider routes are rejected. The page configures the real SDK against
the same fixture origin with in-memory session storage. It presents a fictional
zero-total event and accepts only **Demo Buyer** and **demo@example.test** for
the simulated order; do not enter real buyer, address, phone or card data.

With an unpublished SDK candidate that exports `ProgressiveCheckout`, a fresh
default fixture also offers `/fixture/routed/`. It carries a single checkout
owner across the original event, billing and confirmation paths for the same
fictional free order. The published beta.31 does not export that layout, so
this simulation cannot start with the normal lockfile installation. The loopback
exercise does not enable the real checkout routes or qualify real payment,
recovery, seating or ticket issuance.

The fictional event does not sell accommodation. The fixture returns the same
404 status used by the legacy API for an event with accommodation disabled;
the SDK hides the section for that response. The fixture's
`/api/__fixture/accommodation-status` counter lets the test verify that this
response was actually read. It does not test an event with rooms or a quote.
Stripe's web library attempts to load Stripe.js when imported; the fixture's
content policy blocks that external script, and the free registration does
not use a provider. A real paid checkout requires separate provider testing.

To include a fictional free add-on and a delayed save in the fixture, stop the
proxy and restart it with `TF_SAMPLE_FIXTURE_ADDON=1 yarn fixture`. The
fixture records whether the selected add-on reached the simulated order and
rejects an order attempted before the save completes. Restart the proxy to
clear its in-memory state. This is a UI and integration exercise, not evidence
of real inventory, pricing, payment or ticket issuance.

For a deterministic save-in-progress test, start the proxy with both
`TF_SAMPLE_FIXTURE_ADDON=1` and `TF_SAMPLE_FIXTURE_HOLD_ADDON=1`. Once the
fictional add-on save is pending, the local test harness can release it with
`POST /api/__fixture/release-add-on`; the hold times out after 90 seconds.
This control exists only on the loopback fixture server.

To exercise ticket-holder details after editing a selection, restart the proxy
with `TF_SAMPLE_FIXTURE_HOLDERS=1 yarn fixture` and open
`http://127.0.0.1:4102/fixture/?holders=1`. Use the fictional details shown on
the page. The fixture accepts the completed exercise only when the first holder
matches the updated fictional buyer, and records a boolean rather than the
holder's details. This is a local UI contract, not ticket-issuance acceptance.

To exercise a session change during Edit, restart the proxy with
`TF_SAMPLE_FIXTURE_OWNER=1 yarn fixture` and open
`http://127.0.0.1:4102/fixture/?owners=1`. Its buttons change only fictional
in-memory guest values. This exercise does not simulate a full account login,
browser-managed cookie or cross-device session.

For the currency and bundle owner exercise, start the proxy with
`TF_SAMPLE_FIXTURE_OWNER=1 TF_SAMPLE_FIXTURE_CURRENCY=1 TF_SAMPLE_FIXTURE_BUNDLE=1 yarn fixture`
and open `/fixture/?owners=1&currency=1`. The fixture adds a fictional bundle,
counts every bundle purchase request on receipt and rejects it without storing
buyer details or creating an order. It does not test payment or actual accounts.

For the in-flight order ownership exercise, start the proxy with
`TF_SAMPLE_FIXTURE_OWNER=1 TF_SAMPLE_FIXTURE_CURRENCY=1 TF_SAMPLE_FIXTURE_HOLD_ORDER=1 yarn fixture`
and open `/fixture/?owners=1&currency=1`. The proxy holds the fictional order
response until `POST /api/__fixture/release-order` or a four-minute timeout.
Its status records only the fictional guest label and counts of order, review
and completion requests, plus whether the held response finished or the client
closed it. This control is loopback-only; it does not test a
real payment, account, provider or recovery after an interruption.

When testing an SDK candidate that exposes the new layouts, the fixture can
also require a simulated privacy acknowledgement. Restart the fixture with
`TF_SAMPLE_FIXTURE_CONSENT=1 yarn fixture` to record the submitted Ticket
Fairy marketing boolean separately. A local agent-driven
run verified that accepting privacy alone left that boolean false. This is a
client-side check, not a durable server-side record of privacy consent.

An earlier fixture run used the published beta.28 `EmbeddedCheckout`. A TesterArmy
GPT-6 Luna/high Chromium journey completed one free order with the strengthened
fixture and exact-origin browser guard on 6 November 2026 UTC. The fixture's
independent counters recorded one order request and one completion. This
verifies that fictional path only. It does not issue a real ticket or verify a
payment provider, a seat map, account journeys or recovery after an interruption.
The sample now pins beta.31, a documentation-only update to beta.30's runtime.
A separate Luna/high Chromium run on 12 November 2026 completed the same
fictional checkout with the published beta.30 archive; the fixture recorded one
order attempt and one completion. That run used a diagnostic dependency overlay
and does not verify beta.31. A separate clean frozen Yarn installation and
Gatsby build passed with beta.31 and Node.js 20.20.2. A Luna/high Chromium
journey then completed one fictional free checkout with that installed package;
the fixture counted one order attempt and one completion. It did not contact a
payment provider or issue a ticket.
The selector detects the planned ready-made single-page, progressive and
accordion exports and keeps them unavailable until a release includes them.

The page uses `createMemoryStorage()` and `baseUrl: ''` so the SDK talks only to
the fixture origin. The proxy rejects unknown API routes instead of forwarding
them to Ticket Fairy. Restart the fixture process to reset its in-memory state.
`GET /api/__fixture/status` returns synthetic quantity and completion counters
and, in the optional consent mode after a simulated order, its marketing boolean;
it does not return or store buyer details. Valid fixture-origin order requests
are counted on receipt, before parsing or validation, including requests the
fixture subsequently rejects.

The content security policy restricts subresources, fetch/XHR connections,
frames and form targets to the fixture origin. It does not reliably prevent
top-level or popup navigation, or restrict operating-system process egress.
For a hard egress guarantee run the already-built sample and browser in an
isolated network namespace with loopback only. Do not use this fixture as a
proxy to a real Ticket Fairy or payment service.

## Public test configuration

| Variable | Value |
| --- | --- |
| `GATSBY_TTF_ENV` | `DEV`, `STAG` or `PROD`, matching the approved test event and public client. |
| `GATSBY_TTF_PUBLIC_CLIENT_ID` | The registered public browser SDK client ID. |
| `GATSBY_TTF_TEST_EVENT_ID` | The approved test event's numeric ID. |
| `GATSBY_TTF_TEST_EVENT_SLUG` | Its canonical slug, not a full URL. |
| `GATSBY_TTF_TEST_PAYMENT_ACKNOWLEDGEMENT` | Optional for the read-only preview. Use `I_VERIFIED_TEST_PAYMENTS` only after independently verifying the event and merchant test configuration; it does not enable checkout. |

### Migrating configuration from the original sample

The new settings use different names and meanings; an old `.env` file is not
a drop-in configuration. Use a registered **public** SDK client ID for
`GATSBY_TTF_PUBLIC_CLIENT_ID`; an old `GATSBY_TTF_CLIENT_ID` is suitable only
if your integration contact confirms it is a public client for this host.
Choose `GATSBY_TTF_ENV` for the approved environment rather than copying the
old `GATSBY_TTF_PUBLIC_API_BASE`. Set the event ID and event slug explicitly;
the old brand slug is not an event slug. The old source-origin and Stripe key
settings are not used by this sample. Verify wallet and payment setup for the
actual event with your integration contact.

The old client-secret and access settings must not be carried into browser
configuration. This sample does not use them.

The acknowledgement is not needed to inspect the catalog. It is a reminder,
not proof of provider configuration. Checkout remains disabled even when it is
set. Never enter real card data while testing.

The home page shows the configured ID and slug and links to the corresponding
event route. Those values are initially operator supplied. No SDK request runs
on that preview. When the operator explicitly checks the event, the
sample calls `ttf.events.info(eventId)`. That SDK
call can create or renew an event-scoped session. It compares the returned slug
and requires a nonempty name, then displays both for the operator to inspect.
**View ticket types** reads `ttf.events.ticketsWithMeta(eventId)` and displays
the returned public names and sale-window flags. It creates no cart and does not
show prices, select seats or make waitlist claims. Availability can change; a
time-slot event needs a date-specific catalog before a buyer can select tickets.

The beta.31 event-info facade does not expose an independently returned ID.
Even `events.details().id` can be a fallback to the requested ID when the
server omits one. Matching the slug and inspecting the name helps an operator
check the configured ID; it is not independent proof of the ID or payment
configuration. Confirm the mapping in an authoritative source and qualify
origin access and CORS for your target environment.

## Checkout and session guard

`src/utils/checkout-runtime.js` imports and configures the SDK in the browser
after the operator acts. It caches one successful initialization and one React
Query client; a rejected import/configuration clears the cached promise. The
read-only preview uses a fresh in-memory SDK session with `cookieAuth: false`
and `withCredentials: false`. It refuses to replace an SDK that is already
configured by another flow. This guest-only preview is not durable cart or
full-account configuration and cannot be used to enable checkout by changing
the release flag alone.

The intended wiring, currently disabled in the event page, is:

```jsx
<QueryClientProvider client={queryClient}>
  <EmbeddedCheckout
    eventId={eventId}
    confirmationMode="redirect"
    onComplete={(result) => handoffToVerifiedOrderStatus(result)}
  />
</QueryClientProvider>
```

`EmbeddedCheckout` owns its `CheckoutProvider`. Do not wrap it in another.
The SDK entry imports CSS and assets; a deployed Gatsby build must process
those imports. Static hosts also need the appropriate client-side route
fallback for `/events/*`.

The future payment path is wired to claim an origin-local marker with no order
hash or personal data before it can mount checkout. The read-only preview does
not read or write that marker. If a marker already exists, is unknown, or browser
storage fails, the checkout boundary blocks another session. The marker survives a normal
same-origin reload and navigation, but it is **not** an atomic cross-tab lock,
a cross-device recovery mechanism, a server-side idempotency key or proof of
settlement. Clearing browser data or using another origin/device bypasses it,
and it cannot control retry actions inside the stock SDK UI.

The published beta.31 React SDK probes the `window.localStorage` property at
module import, even with an in-memory adapter. Browsers that throw when the
property itself is accessed may still be unable to load the preview until the
SDK fixes that import. A denied `getItem` call is separately covered by the
fictional event-route test.

There is no automatic marker reset. After independently establishing that the
test session has no unresolved payment or order, a developer may remove
`tf-sample-checkout-unresolved-v1` from this origin's browser local storage.
Removing it does not reconcile an order; never clear it merely because a
request timed out or a page closed.

## Payment and return handling

`onComplete` returns a `PlaceOrderResult` that can contain `orderHash`,
`pending`, `needIdVerification` and `pendingVoucherUrl`. A callback, a missing
`pending` flag, a redirect or a closed popup does not prove settlement or
ticket issuance. Never invite a new payment solely because an outcome is
uncertain.

A production host must securely hand the order reference to its backend and
reconcile the authoritative Ticket Fairy order with provider status. It must
preserve unresolved state across refreshes, navigation, other tabs and devices;
handle idempotency and interrupted attempts; complete identity verification;
and securely deliver any pending voucher after validating its provider URL.
Do not log order hashes, voucher links, session tokens or buyer/payment data.

The Stripe Payment Element can return to the current page with
`payment_return=true` after a full-page navigation. That reload discards this
sample's in-memory result; the sample does not reconcile the return flag.
Popup payment rails can return to Ticket Fairy's origin, which a third-party
host cannot inspect with same-origin polling; the expected cross-origin message
and recovery have not been qualified here. Do not claim those rails work based
on this sample. The beta guards some same-store retries, but its payment button
may still be offered after an ambiguous result. Resolve the message, action
and reload recovery with authoritative status before allowing payment.

## Routes and developer examples

| Route or source | Current behavior |
| --- | --- |
| `/` and `src/pages/index.js` | Opens the explicitly configured event, as the original sample did. |
| `/fixture/` | Local-only simulated free checkout; its beta.30 Chromium free-order path passed the scoped agent journey described above. |
| `/events/[slug]/?eventId=...` | Requires the configured ID and slug, then operator consent before SDK session creation. Payment remains disabled. |
| `/billing/billing-info` and `/billing/checkout` | Explain that billing and payment moved into the embedded flow; 1.x carts cannot be resumed here. |
| `/billing/checkout-complete` | A neutral notice; it cannot establish the state of a legacy order. |
| `/orders` and `/order` | Unavailable until full-account authorization and buyer isolation are enforced. |
| `/buy/resold/ticket` | Unavailable until the buyer-side resale acceptance and same-session cart creation are established. |
| `src/utils/sample-config.mjs` | Validates public demo settings and the configured route. |
| `src/utils/checkout-guard.mjs` | Advisory local unresolved-session marker, not a security or payment boundary. |
| `src/utils/checkout-runtime.js` | Browser-only SDK setup and React Query client. |
| `docs/layouts.md` | Ready-made checkout layouts and their SDK dependencies. |
| `docs/route-migration.md` | Original routed checkout progression and SDK compatibility work. |
| `docs/account-and-resale.md` | Current orders, tickets, sender resale and buyer resale contracts and their prerequisites. |

`TicketsContainer`, `BillingInfoContainer`, `PaymentContainer`,
`ConfirmationContainer`, `MyTicketsContainer`, `OrderDetailsContainer`,
`TicketResaleContainer`, `LoginModal` and `ForgotPasswordModal` are not
drop-in 2.x exports. Use `EmbeddedCheckout` for the stock event flow; the
other ready-made variants are pending the SDK update. Do not reconstruct 1.x
carts from browser local storage. `ResumedCheckout` requires an existing cart
in the same session.

The [published beta.31 guide](https://www.npmjs.com/package/tf-checkout-react/v/2.0.0-beta.31)
describes its ready-made components and composed layout recipes. The
[API reference](https://unpkg.com/tf-checkout-react@2.0.0-beta.31/docs/API.html)
provides the detailed component, hook and engine reference.

## Work remaining before release

- Resolve and qualify the Gatsby and published seat-map peer conflicts,
  including the seated checkout path.
- Run the contract tests and qualify Gatsby routing, CSS and assets in a
  deployed browser environment.
- Confirm the approved event, ID/slug mapping, origin access and the actual
  test merchant configuration.
- Fix and qualify ambiguous-payment handling, return/popup flows, durable
  reconciliation, idempotency, vouchers, identity verification and recovery.
- Resolve the SDK/backend ambient-cookie buyer isolation issue; implement and
  test an approved full-account journey before enabling order or resale views.
- Establish the buyer-side resale invitation, acceptance and same-session
  cart contract. Test owner changes, authorization, CSRF and uncertain writes.
