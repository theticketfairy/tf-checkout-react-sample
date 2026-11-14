# Development progress

## 2026-11-14: catalog run on the beta.32 candidate

The read-only catalog journey passed in Luna/high Chromium run
`01a1dbdf-9287-7645-8e72-1cbe0340b518` on sample `8641b11` and central
`124c078`. It covered event mismatch, retry, entity display, unavailable
storage reads and date-dependent ticket availability. The fictional fixture
recorded no order attempts. The temporary SDK installation matched all 303
files in the diagnostic beta.32 React archive; other dependencies were linked
from an existing installation. A source map matched the selected SDK ESM, but
the test did not independently bind the browser's executed JavaScript to that
file. See [central test PR 639](https://github.com/theticketfairy/automated-testing/pull/639)
for the bounded record and remaining release checks. This was not a real-event,
payment, checkout or native-device test.

The local sample installation has been restored to the pinned published
beta.31: its 268 package files match the registry archive, with its existing
nested dependencies preserved. This supersedes the historical beta.22 local
installation warning below; it is not a fresh frozen install.

## 2026-11-14: paired SDK and resale follow-up

The exact unpublished beta.32 React archive built from shared-libraries
`adcb675` passed the getter-denial catalog journey with GPT-6 Luna/high in run
`01a1db56-03b4-7fad-a30b-78bd4a233fcf`. Its installed package and served ESM
were checked against that archive and source; the fixture recorded one event
read, one catalog read and no orders. This sample still pins published beta.31.
The beta.32 archive requires a further third-party notice correction and has
not been published; this run does not qualify a later repacked archive.

Shared-libraries candidate `4e5cfab` retains resale context on add-on
repricing and suppresses the generic summary that lacks that context. It is
unpublished and does not establish a complete or accurate replacement summary:
effective invitation-included add-ons, fees, currency presentation, buyer
ownership and order reconciliation remain open. Keep the resale route disabled
until those contracts and the corresponding web and native journeys pass.
Independent mocked review also found that a reconstructed store loses resale
context, an unguarded engine can retain it across buyer changes, and the stock
summaries may label an incomplete fallback amount as the total. The sample must
wait for an authoritative same-buyer, same-cart quote and placement validation;
the review did not test a live payment or establish a production incident.

## 2026-11-14: read-only catalog review fixes

The read-only configured event route no longer reads the unresolved-checkout
marker or blocks when marker reads fail. The separate live checkout boundary
still fails closed on the marker and remains release-disabled. Ticket rows use
“Sales period open; check availability” for an open sales window, including
when held inventory yields a zero maximum; this does not promise a ticket.
The loopback fixture can exercise the normal event route, including an initial
slug mismatch, without contacting a real host. The published beta.31 SDK still
accesses the localStorage property during import, so a browser that throws on
that property itself needs an SDK fix even though the preview uses memory.

On sample `909cb5f` and central test `32827f1215`, Luna/high run
`01a1db27-133a-71f7-bc05-69aab4a43cc4` passed with the published beta.31 SDK.
It exercised the normal configured event route, rejected a wrong route and
wrong event slug, browsed with an unresolved marker and denied `getItem`, and
checked retry, held-inventory wording and time-slot presentation. The fixture
recorded no cart or order. Report SHA-256:
`fa25c70437654380cc2e64f6359ea6b102d6e9ecdb925086875e75176a6af03f`.
The separate property-getter journey failed on published beta.31 in run
`01a1db2a-50ec-7960-aae3-2144d39c9188`: the event check stopped before its
first API read. The regression remains open until the SDK can import with a
throwing storage getter while an explicit in-memory adapter is supplied.
An unpublished SDK candidate `cbf333b` subsequently passed that same
source-bound scenario in Luna/high Chromium run
`01a1db37-475f-76e4-94d2-934cf5636156`, using this sample at `980c3d1`
and central test `b763f4733e`. It observed one event read, one catalog read,
and no cart or order. The sample still pins the published beta.31 SDK, so the
getter fix is not available through its lockfile until a reviewed release.
Independent review later found `cbf333b` could silently drop writes when storage
disappeared before its first use. That candidate remains held; the getter-only
run does not establish safe default-adapter persistence.
The corrected unpublished SDK source `9b3809e` passed the isolated getter
journey in Luna/high run `01a1db45-2e05-7411-9658-50cadea2c134` and its
separate default-adapter transition tests. Published beta.31 remains unchanged.

## 2026-11-14: read-only event catalog

The configured event route can now fetch the published SDK's ticket catalog
after its ID/slug check. It displays names and sale-window state as text,
handles loading, failure, retry, empty and time-slot cases, and does not create
a cart, offer a waitlist or take payment. It uses a fresh in-memory SDK guest
session and refuses to replace an already configured SDK owner. The test
payment acknowledgement is no longer needed for this read-only preview; it is
still checked at the held checkout boundary. The loopback fixture exercises the
same component with fictional data. This is not a qualification of real
inventory, payment, the routed checkout or the original account/resale routes.

The local-only `/fixture/routed/` candidate connects the unreleased
`ProgressiveCheckout` to the original event and billing URLs under the same
mounted route owner. It requires a fresh fictional fixture and SDK session;
the published beta.31 does not export that layout. Its confirmation is for a
simulated free order only. The real checkout gate, uncertain-payment recovery
work and account/resale holds remain in place.

The catalog candidate passed a fresh frozen install, a clean Gatsby production
build, 37 contract tests (one pre-existing opt-in RSVP socket test skipped),
and source-bound Luna/high Chromium run `01a1db0e-f53c-7a99-85cb-9a7a35a8fc02`
using sample `70bb727` and central test `5d7eecc0d`. The browser exercised
failure, retry, decoding and time-slot behavior; the fixture recorded no cart
or order. These results do not qualify live checkout.

Routed fixture run `01a1db12-e2bd-7556-979c-2e1c562f4642` passed with
Luna/high and Chromium using sample `70bb727`, central test `eec2f5a77`, and
an unpublished SDK archive built from shared-libraries source `34c6ff7`. The
archive has the same version string as published beta.31 but different code;
it is a local candidate, not an npm release. The test checked each original
event and billing URL and the fixture counted one free order and completion.
It does not qualify provider payments, issuance, seating, browser reload,
buyer isolation or interrupted-payment recovery. The fixture blocks Stripe.js
and reported development WebSocket and missing accommodation requests.

Follow-up source review found that the 404 accommodation request is meaningful:
legacy returns it when the event's accommodation flag is off, and the candidate
SDK treats 403/404 as an empty catalog. The fixture now returns an explicit
unavailable response and counts reads. The routed test checks that response
was read and that no accommodation section or card form is shown. This remains
a zero-total exercise and does not test a bookable room or quote. Stripe.js is
requested by its package on import and blocked by the fixture's CSP; it is not
the free-registration path or evidence that paid checkout works.

Routed run `01a1db19-2dc1-7ac4-a119-b8b5d5fa73b8` passed the strengthened
Luna/high journey with sample `cad6af2`, central test `69ef7814ba` and the same
unpublished SDK candidate from `34c6ff7`. The fixture observed one unavailable
accommodation read and one simulated free order and completion. The report
SHA-256 is `689b9affa26ba3711e00a6b1933bdf0cdce64ebb40234b51d87ee2cce04bc8f6`.
The fixture contract suite passed 38 tests, with one existing opt-in skip.

## 2026-11-12: local dependency drift

The sample manifest and lockfile pin `tf-checkout-react@2.0.0-beta.31`, but
the existing `node_modules` in this worktree contains beta.22. Do not use that
installation to verify or run the current sample. The earlier beta.31 checks
below used a separate clean frozen installation. Reinstall from the lockfile
when there is sufficient stable disk space, then recheck the installed archive.

## 2026-11-12: resale pricing contract review

Source review found that the legacy resale checkout can substitute add-ons
included with an invitation for the submitted selection. Its separate cart
summary requests a price breakdown without resale context. The sample's resale
buyer route therefore remains unavailable until the SDK can obtain the
effective add-on IDs and resale-priced summary, validate them at placement,
and reconcile interrupted invitation actions. No live resale or payment was
tested. See [account and resale integration](account-and-resale.md).

## 2026-11-12: sample dependency follow-up

Three scoped Yarn resolutions update Gatsby's `path-to-regexp` to 0.1.13,
GraphQL code generation's `lodash` to 4.18.1 and its relay compiler's
`immutable` to 3.8.4. These are outside the requesting packages' declared
ranges. The Gatsby build and 29 sample contract tests passed locally on Node
20.20.2. A fresh frozen installation from sample source `61f0f71` also built
and passed the 29 contracts. Its 42 tracked files matched the source archive,
and all 268 installed SDK files matched the published beta.31 archive. A
separate temporary Gatsby project built a page with a GraphQL fragment and
generated TypeScript query definitions using the same installed dependencies.

Luna/high Chromium run `01a1cffc-9372-7f4d-bd3b-6a001080a5ca`, using that
clean sample and central source `aa6da4575`, completed one fictional free order;
the fixture recorded one order and one completion. The report SHA-256 is
`72e15d55a33740a2108637c78a6c6d6fe520f962c29106e623a49cc76acbf1ab`.
It does not establish real payment, issuance, seating or account behavior.
The separate route-navigation run `01a1d000-88f6-7a6d-a526-d99404e7e4a4`
reached the existing migration notices but failed its final 404 assertion:
Gatsby's development server showed its own diagnostic 404 instead of the
sample's built 404 page. The failed report SHA-256 is
`6d6ee9f55d9a0de4a25435f056b264ad6a9c25e03e3af8ee3208fe562c4b8c41`.
The production-preview rerun `01a1d004-8f10-7b76-bd96-c7eceb4010fc` passed
the route and 404 navigation checks. Its report SHA-256 is
`0ce802663606e187fd60e48f72f5c5933a4e27dcf19f6a4cd11ba15f26316526`.
Those routes still show notices; the run does not qualify their original
checkout, account or resale functionality.

A Yarn dependency audit changed from 29 high and 11 moderate findings to 18
high and 7 moderate; the remaining findings include `sharp`,
`webpack-dev-middleware` and GraphQL tooling. These counts describe affected
dependency paths, not distinct advisories. This is not a clean audit or a
qualification of those overrides for every Gatsby project. Independent review
found no concrete dependency regression in the checked scope; the original
sample workflows remain outstanding.

The audit comparison was repeated from baseline `4e1e173` and candidate
`4ead0aa`, whose lockfile SHA-256 values are respectively
`cc28920ab0752fd0807380e5aa72632a0bcc41269ba438aa93600851c42ebd7d` and
`21cbece39ca10704af7838dbd6aee9d339598c04d4b311ca4a61e509921bc086`.
The raw audit reports have SHA-256 values
`9ab9087911fd13b389027718ad68480c1af3e14d5c680126d6088f35ac6ea2c6` and
`2e2c20ee2d551b714da0c5987cccc8bb8cf6c4d9d27768308a550463ee3cbf68`.
A repeated clean-source build logged Node 20.20.2, Yarn 1.22.22 and the candidate
lock hash before succeeding; its log SHA-256 is
`a149beae1f325c7174201bedbcabe15bc275e5e5602f17ad65a17aebfabc0cfb`.

## 2026-11-12: RSVP fixture candidate

An opt-in loopback fixture and sample page exercise the unpublished React RSVP
form with one fictional email. The router counts attempts before body parsing,
rejects other email values, and can simulate a confirmed or interrupted
response. It never sends email or stores the address. A Luna/high Chromium run
`01a1d011-0730-78e0-bcb1-74d6704416a9` passed on sample `a17148c`, central
`9c70194a4` and SDK `88f6c9c`, recording one confirmed and one interrupted
fictional attempt. The local candidate package SHA-256 was
`5793a8589dc4374c8eda451dbd41630dde511a5cc6be683ad12573a09a38bbd8`;
all 271 installed members matched it. Dependencies were reused via an isolated
overlay. An earlier run failed while the page was still loading and remains
failed. This is not production, native, event-eligibility or durable-recovery
acceptance.

A follow-up fixture can hold a fictional RSVP response while the agent
switches away from its event and returns. Its local release control is guarded
by the opt-in fixture and cannot send email. The held-response Luna/high run
`01a1d01a-e3b8-7e92-a712-9503c66ffb14` passed with SDK `b654327`, sample
`1a98c8f` and central `875654c23`. It recorded one fictional RSVP attempt and
a released response; the agent saw an empty field on the other event and
uncertainty after returning. The candidate archive SHA-256 was
`4b05d99915d67df8b3e08ee79dca231a6746b1f91146452df6e75e40e1981321`.
That earlier test did not prove the connection was still open before release.
The strengthened Luna/high run `01a1d030-8867-753f-bb63-607c1f2a4370` did:
the fictional client was connected at release and its response finished.

The cross-session run `01a1d04e-2158-724a-b3a9-65fa036402f2` failed because
Gatsby served a stale SDK bundle. After the task-owned cache was moved aside,
run `01a1d054-51bf-7041-b474-cde241ef6499` passed with SDK `e624a4a`, sample
`a602c65` and central suite `0b48ec8a4`. The served SDK source matched the
installed candidate, and the fixture recorded one RSVP attempt across a
session reset. It does not establish real delivery or backend idempotency.
The fixture is merged into local sample revision `de33240`; its contract suite
passed 30 tests with the opt-in socket test skipped in that run. The socket
test then passed separately with its local fixture enabled. The integrated
sample and final SDK candidate still need their own source-bound browser run.

## 2026-11-12: published beta.31 SDK

The sample now pins the published `tf-checkout-react@2.0.0-beta.31` archive.
The paired web and native beta packages and their Markdown and HTML guides were
verified against the trusted CircleCI artifacts. This release changes docs and
version metadata only; its runtime matches beta.30.

A clean Yarn Classic frozen installation, Gatsby build and all 29 sample
contract tests passed on Node 20.20.2. A source-bound Luna/high Chromium run
`01a1cfe2-c999-7dd4-9b3d-c633f6ffac0a` then passed the fictional embedded
free checkout with sample `e6dc417`, central `e169c9b1` and the published
beta.31 archive. The fixture counted one order and one completion; it did not
contact a provider or issue a ticket. Gatsby and the seat renderer still report
the documented peer warnings. Original account, resale and real-event payment
routes remain held pending their ownership and recovery contracts.

## 2026-11-12: layout lifecycle follow-up

Unpublished SDK candidate `82f2b90` passed the fictional currency and bundle
session journey on central source `4fe9a77c` in Luna/high run
`01a1cfac-d3c2-7660-8cc4-0bf68ea1e3ed`. The fixture recorded A/EUR, A/USD
and B/EUR, with no ticket or bundle order attempts. Toggle and post-unmount
coverage is separate from that browser journey. The candidate is awaiting
independent review; it does not qualify real accounts, payments or recovery.
That review subsequently reproduced a retained and in-flight web Pay action
using the prior guest after a session switch, with a fictional transport. The
candidate remains held while payment ownership is corrected.
The new held-response fixture independently reproduced the in-flight case in
failed Luna/high run `01a1cfbb-d035-79ed-ab28-1595ee7b2962`, using sample
`3d7a7dc` and central `2f8715bb8`. The fictional service counted a review and
free completion after the switch; the test expected neither.

The corrected candidate `7b77039` passed that in-flight fixture in Luna/high
run `01a1cfd1-8187-7cb5-8691-892ca5a4a786`, with sample `ccbd0c4` and central
`c2c3e9d78`. The A response finished after B was selected, with no review,
free completion or completion screen. Separate post-completion receipt and
manual verification findings remain under repair; this is not real-provider or
account acceptance.

## 2026-11-12: bundle boundary follow-up

An unpublished SDK follow-up (`55d435f`) passed the fictional session-switch
journey on current central source `cc39d127` in Luna/high run
`01a1cf9b-3927-7776-aa8a-7eae68ea11f0`. The fixture recorded the expected
currency requests and zero ticket or bundle order attempts. Its synthetic
hook and transport checks also cover an unsupported layout mounting alongside
an unrelated standalone flow. The SDK follow-up is awaiting fresh independent
review; real accounts, provider behavior and recovery remain unqualified.

## 2026-11-12: current central fixture run

The fictional currency and bundle journey passed on the current central test
branch (`223371f45`), using sample fixture `e8ca250` and unpublished SDK
`2e0f809`. Run `01a1cf85-b4db-797f-a9f2-03d80d6cf09a` used GPT-6 Luna/high;
the fixture recorded A/EUR, A/USD and B/EUR requests with zero order and
bundle-purchase attempts. The SDK archive SHA-256 was
`718b382a83f9ff6877148c223312b88edfcc02d536ad2723727759d71cebbf61`.
The sample source matched the recorded fixture commit; dependencies were reused
locally. A subsequent independent review found that mounting the guarded layout
with an unobservable storage adapter can block an unrelated standalone bundle
flow. The fixture is now integrated here, and its 28 contract checks pass. The
SDK candidate remains held; this run does not qualify its final package, real
accounts, payments, inventory or recovery.

## 2026-11-12: bundle draft and dependency follow-up

A separate fictional sample fixture (`e8ca250`) and central journey
(`8d7833b`) exercised a candidate SDK with two buyer sessions and a bundle
draft. The Luna/high run `01a1cf6d-e462-702c-abf7-0bf75a7ffc0a` observed the
old buyer fields disappear after each switch, with no order or bundle purchase
attempts. Independent review subsequently found a standalone bundle reset
regression and an unobservable-storage buyer switch that still require fixes.
The SDK candidate has not been integrated into this branch, and the run does
not qualify real accounts, provider behavior or recovery.

A metadata-only strict npm experiment on Gatsby 5.16.1 tried overriding its
ESLint configuration and ESLint to newer major versions. It then encountered
the experimental React server renderer's incompatible React peer. Those
overrides cross Gatsby's declared dependency ranges and were not adopted; the
documented Yarn Classic installation remains the verified path.

## 2026-11-12: fictional currency-session fixture

An opt-in loopback fixture now exposes two fictional sessions and USD/EUR
currency responses. It records only the session label and requested currency,
so the central browser journey can verify that a new buyer receives the
quick-buy currency without creating an order. The 27 sample contract checks
pass. The first Luna/high browser run failed: after switching from fictional
session A to B, the page still showed USD and the fixture recorded no B
currency request. A later run against SDK candidate `2a3f1b9` passed that
specific journey (`01a1cf4e-2780-72e7-a702-a1820e87858f`), recording A/EUR,
A/USD and B/EUR with no order attempts. Independent review then found that an
unsent bundle draft can survive the buyer switch and be submitted under the new
guest. The SDK fix remains under review; this fixture does not yet cover that
bundle case or establish live pricing and buyer isolation.

## 2026-11-12: candidate package installation check

In a clean copy of sample `50af5ae`, a local unpublished SDK archive with the
bundled seat renderer installed with ordinary npm resolution on Node 20.20.2.
The sample built and all 27 contract checks passed. The SDK archive SHA-256 was
`ac313b167ec52a8e713b60dfea9d055d33d7325f5a26b8ef73f8448a7d5d671b`;
it used an existing local build and is not a release artifact. npm reported
Gatsby peer overrides. Strict npm resolution still fails in Gatsby 5.16.1
because its ESLint plugin and `eslint-config-react-app` peer ranges conflict.
Testing Gatsby 5.6.1 did not resolve strict installation: its experimental
React server renderer requires a different React version. The checked-in Yarn
lockfile remains the documented install; these checks do not qualify real
checkout, seating, payments or the unpublished SDK.

## 2026-11-12: free-registration fixture response

The fictional completion endpoint now returns the original fixture order hash
and matching identity-verification flags, as the legacy endpoint does. This
lets the sample exercise the unreleased SDK's response validation without
pretending the fixture proves ticket issuance or backend behavior. All 26
sample contract checks pass.

## 2026-11-12: unpublished layout candidate

The single-page, step-by-step and accordion layouts each completed one
fictional free order in separate Luna/high Chromium runs against sample
`dca661e`, central suite `9a264ac6a` and unreleased SDK source `aa5ac35`.
The fixture recorded one order attempt and one completion in each run. The
sample installed the SDK from a temporary local tarball; these runs do not
qualify later SDK changes, real payments, seating, account actions or recovery.

## 2026-11-12: reproducible Gatsby fixture install

Yarn Classic 1.22.22 generated the committed lockfile from a fresh install on
Node 20.20.2. A second clean directory installed it with `--frozen-lockfile`,
built the sample and passed the 26 sample contract checks. The first installation built
Gatsby 5.16.1 and ran the fictional free checkout in Chromium with Luna/high
(`01a1cf0f-08c7-7c9d-b944-c1ba9f0891ec`): one order attempt and one completion.
That run used sample source `b69bf92`, central test source `93af60f`, and the
published beta.30 SDK bundle, SHA-256
`e4003d2c098da73d4037f04ac3d9044ebe23b6e444d688b4ed051b968027073d`.
The lockfile SHA-256 is
`8ac63a0fc485bbf8bc38dbe50bd0dd4e30f9943a9f20dde95060fc9077293ca6`.
Yarn reports Gatsby and seat-map peer warnings; this does not qualify seats,
real payments, issuance, account flows or recovery.
A separate frozen installation and build also passed on Node 18.20.5.
`yarn audit --groups dependencies --level high` returned 29 high findings in
its summary, all on paths through Gatsby, including `sharp` and
`webpack-dev-middleware`. They have not been assessed for this deployment or
fixed by the lockfile; a clean build does not resolve those advisories.

## 2026-11-12: current SDK pin

The sample manifest now pins the latest published shared-core React SDK,
`2.0.0-beta.30`. Luna/high run `01a1cefc-4aa6-7c2b-8694-921a97ed2c55`
completed one fictional free order against sample source `058ca83` and central
test source `0373b2ad6`; the fixture recorded one order attempt and one
completion. The installed SDK was the published beta.30 archive, SHA-256
`7686b6ad53a7a792abb8e62463f939d65b8f2d09ddee11c4511e14457fcc8536`.
The run used a clean source copy and borrowed diagnostic dependencies, not a
clean install or lockfile. Real payments, ticket issuance, account flows and
recovery were not tested. The historical beta.28 runs below remain evidence for
their original package only. See the later clean-install result above.

## 2026-11-06 UTC: separate Vite experiment

An isolated Vite experiment retained the sample's route paths and passed a
fictional checkout and route-notice journey using an unpublished SDK archive.
It also installed a candidate dependency graph with strict peers. Independent
review found that replacing Gatsby would not preserve the original sample's
framework and deployment contract, and the route checks did not restore the
disabled account, resale or real checkout flows. The experiment remains on its
own local branch; the Gatsby sample continues here. A qualified SDK release,
working original workflows and a reproducible lockfile are still required.

## 2026-11-06 UTC: stronger fixture verification

The fixture now counts order requests before validation, including rejected
requests, and the central browser test admits only the loopback fixture origin.
The 24 local fixture and configuration contracts passed. Luna/high run
`01a1aee1-e9ff-7199-bf24-7a6c8a240fb2` passed the published beta.28 embedded
checkout against sample source `d7fe344` and central test source `091125c72`.
It completed one fictional free order, with one request and one completion.

The unreleased SDK candidate at `a4b4120` also passed the three ready-made
layout journeys, the add-on and held-save journeys, and the privacy journey
against the same sample and central sources. The privacy test observed no order
request before acknowledgement and recorded no marketing opt-in. These runs
used a diagnostic Gatsby install with a peer-dependency bypass and an added
`ajv@8`. They do not qualify the dependency graph, real payments, inventory,
ticket issuance, account isolation or interruption recovery.

## 2026-11-05: add-on fixture in progress

The loopback fixture can opt into a fictional free add-on with a delayed save.
It records the saved quantity, the order quantity and any order attempted while
the save was pending. The 20 local contract tests pass. Luna/high run
`01a1ae9c-8c73-70dc-bd77-8439625a1a39` completed one simulated order with the
add-on against fixture commit `85206ea` and central test commit `53c1caf64`.
The Gatsby UI source was sample commit `6d4b5e8`; the local React SDK archive
was built from shared-libraries commit `9d0ff4a`. This is not provider,
inventory, real-price or ticket-issuance acceptance.

A second fixture mode holds an add-on save until the local test releases it.
Luna/high run `01a1aea0-2818-7a2b-88e6-8ab6e37d2b4e` observed Continue to
payment disabled while the save was held, then completed one fictional order
with that add-on. The fixture and test changes were uncommitted for this run;
the committed-source rerun `01a1aea2-b068-7ad7-8812-8aa8c1b46ce2` also passed
against fixture commit `4526851` and central test commit `e44a63428`. It used
the same Gatsby UI and SDK candidate above. This confirms the fictional gate,
not real payment, inventory, pricing or ticket issuance.

## 2026-11-05: local free-checkout verification

The sample still pins `tf-checkout-react@2.0.0-beta.28`. On the draft based on
`fd139ec`, Gatsby 5.16.1 built 11 pages with Node 24.19.0 and npm 11.17.0.
Unused Gatsby image-processing plugins were removed. The diagnostic install
used `--legacy-peer-deps` and a no-save `ajv@8` to compensate for omitted peers;
it is not a clean or reproducible install, and no lockfile was generated.

The loopback fixture now exposes only synthetic order counters for independent
verification and strips upstream cache/CORS headers from the proxied site. Its
18 Node contract tests pass. TesterArmy, using the ChatGPT subscription and
`gpt-6-luna` at high effort, completed the fictional free EmbeddedCheckout in
Chromium: runs `01a1adb5-fdb7-7fe5-9b21-a19741b22493` and
`01a1adba-a8dd-7372-9579-ba6aae72b5aa` each passed one test. The second run
used the final proxy-header helper. The fixture confirmed quantity 1, one
simulated order attempt and one completion in each run.
The sample and central scenario changes were uncommitted during those first two runs.
After the sample and test changes were committed locally, run
`01a1adbd-eecd-719c-9277-1b96111b6469` also passed 1/1 against sample commit
`668274f` and central test commit `02696dc7d`.
The central scenario is on local branch `codex/sdk-sample-fixture-e2e-20261105`.
The exact scenario
SHA-256 was `8c22900f88352063f418d2e7f9fb3f86f6f6da4a58f1eb850e0d2f068b6c5645`.
This is not evidence of real payment, ticket issuance, seating, account
isolation, routed checkout, or the unreleased layouts.

Open work remains: fix and qualify the SDK's React peer dependency graph; a
separate strict metadata-only install also found a Gatsby 5.16.1 conflict
between the TypeScript ESLint plugin versions it requests;
generate and verify a genuine lockfile; qualify the new checkout layouts and
their route, add-on, seat-hold and payment-recovery behavior; and restore the
account, order and resale examples once buyer isolation is verified. The
real-event and routed prototypes remain gated.

In an isolated Gatsby-only metadata probe, `gatsby@4.20.0` with React 18
passed npm's strict peer resolution and `npm ls --package-lock-only --all`.
That version dates from 2022; npm's audit of that probe reported 81 dependency
advisories, including 2 critical and 50 high, compared with 49, including no
critical and 27 high, in the Gatsby 5.16.1 metadata probe. These are dependency
advisory counts, not established exploits in this sample. A separate Gatsby 4
sample build with an experimental peer-bypass install stopped on a missing
webpack peer, so it did not qualify that version. The sample remains on Gatsby
5 rather than downgrading merely to silence peer errors. A pnpm 10 strict
metadata probe also rejected Gatsby 5's own ESLint, experimental React and
webpack peer mismatches. Neither probe changes or resolves the SDK's separate
`tf-seat-map-view` React peer mismatch.

## 2026-11-04: SDK 2.x sample migration draft (historical)

The existing Gatsby routes and header/footer are being migrated to the
shared-core React SDK. The public SDK is pinned to 2.0.0-beta.28; browser-side
Basic authorization and 1.x-only container imports are removed in the draft.

- An explicitly selected test event can be inspected after the operator starts
  an SDK session. Real-event checkout remains gated pending SDK recovery and
  authoritative payment status.
- A loopback-only free-order fixture uses the real SDK and a fixed mock API.
  At this checkpoint it had not yet been built or exercised in a browser.
- The sample selector anticipates the SDK's proposed ready-made single-page,
  progressive and accordion layouts. Their exports are not in beta.28. A
  hard-disabled host-route prototype is present for review, but reusable routed
  checkout ownership belongs in the SDK before this sample can use it.
- The original account/order/resale paths remain blocked while the SDK's
  full-account identity boundary, order details and resale layouts are
  developed. They are pending compatibility work, not dropped features.
- A minimal React 18/beta.28 dependency-resolution experiment found peer
  warnings and a strict-peer failure. At this checkpoint the Gatsby install,
  real lockfile and full build remained outstanding.

See [README](../README.md), [layouts](layouts.md) and
[account and resale](account-and-resale.md) for precise integration and
qualification requirements. Shared SDK draft [#191](https://github.com/theticketfairy/tf-shared-libraries/pull/191)
contains an unreleased OrderHistory layout and is on hold for buyer isolation.
