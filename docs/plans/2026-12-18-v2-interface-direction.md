# v2 interface direction

Status: working plan for the interface workstream, a minor release. The first slice is
implemented on the `feature/v2-ui-ux` branch; `ROADMAP.md` lists the work packages and what
remains.

## Positioning

ZakApp is a zakat-first wealth companion: record what you own, see what may be due under
the method you chose, follow your hawl, and keep proof of what you gave. It is not a wealth
manager, an investing app or a giving marketplace. On screen it records and estimates; it
cites methods and never issues a ruling.

## Principles

1. **One obligation state per screen.** The engine is the only calculator. Due, nisab,
   hawl and method are derived once and feed the hero, the hawl chip, the next-step card
   and payment prompts.
2. **Unknown is not zero.** Loading, unavailable and empty are different states. A figure
   is shown only when it can be computed; otherwise the screen says what is missing.
3. **Answer first, then why, then source.** Every total leads to its inputs, method,
   nisab basis, dates and source.
4. **Zakat first.** Every screen answers "does this change what I may owe?"; nothing is
   added just because other finance apps have it.
5. **Exact privacy wording.** Say what the code does. The current accurate phrase is
   "encrypted on your device before sync"; the server holds ciphertext for client records
   and legacy rows may still be plaintext until migrated. Never claim end-to-end
   encryption, zero knowledge or that the server cannot read records.
6. **Calm, not gamified.** No streaks, badges, fake urgency, guilt or absolute accuracy
   claims.
7. **Mobile-first and accessible.** WCAG 2.2 AA: one h1 per page, visible focus, 44px
   targets, 320px reflow, safe areas, keyboard operable dialogs, translated navigation.
8. **Open-source craft.** Delete what is unused, keep one component vocabulary and one
   icon set, and give every new rule a test or a source check.

## Information architecture

- **Primary:** Home (`/dashboard`), Wealth (`/assets`, with an Assets and Liabilities tab
  switch), Zakat (`/nisab-records`), Payments (`/payments`).
- **Secondary:** Calculator, Analytics, Knowledge Hub and Settings, grouped under Tools,
  Learn and You.
- **Operator entries:** Admin and the stress-test seeder are administrator tools;
  Diagnostics is authenticated and hidden from non-admin navigation.
- **Mobile:** a five-item bottom bar (Home, Wealth, Zakat, Payments, More). More opens a
  grouped drawer. The sidebar starts at 768px so tablets never lack navigation.

## Obligation state

One derived state covers loading, error, empty, no record, nisab unavailable, active
(above or below nisab) and paid or remaining.

- A record that carries a nisab basis keeps its own `zakatAmount` for the running year;
  otherwise the live engine result is used.
- The hawl chip follows the same source as the hero so the two cannot contradict each
  other.
- An empty account sees a short setup checklist on the dashboard. It is not redirected to
  onboarding and is never shown a zero due amount before entering anything.
- A zero-obligation year says "No zakat due for this year"; it never reads as "payments
  recorded".
- Payment remaining is the recorded due amount minus payments scoped to that record.

## Visual system

The Nur (light) and Qamar (dark) token layers live in `client/src/index.css`.

- **Brand:** deep forest green is the light brand colour (headings, active navigation).
  In Qamar, manuscript gold takes the brand and secondary role.
- **Accent:** burgundy. Nur uses `#660033` for `--primary` and `--ring`; Qamar uses a lifted
  burgundy `hsl(335 44% 46%)` with white text and a separate lighter focus ring so it
  clears 3:1 on both the page background and cards. `--chart-2` follows the accent.
- **Rationed slots:** primary calls to action, the zakat-due figure, the hawl moon marker,
  the logo's Arabic mark and focus rings. Links use the brand colour.
- **Warnings stay amber** (`--warn` tokens). Danger keeps its own brighter red so a due
  amount or button never reads as an alert.
- **Type:** Outfit for display, Inter for body, Amiri for Arabic. Cards use one radius
  (14px) and the lowest elevation tier; icons are line icons, never emoji in functional UI.
- **Contrast:** check every changed pairing on the surface it sits on, in both themes,
  before committing. Do not copy hex values between the mockups and the app; convert and
  measure.

## Work packages

Done in the first slice: navigation and information architecture; single obligation
state and empty-account checklist; onboarding landmarks, progress semantics, Back and
skip dialog, canonical final step; burgundy accent tokens; accurate trust copy with a
source gate and English/Arabic key parity; removal of dead presentation code.

Next: finish Payments, Zakat year records with the calculation receipt, Calculator,
Settings and the footer to the same system; prefetch the primary route chunks after the
first screen settles; add recent payments and resume state to Home; add axe and viewport
smoke checks at 320, 390, 768 and 1440 in both themes and RTL.

Deferred to later releases: durable onboarding drafts, a separate obligation-state hook,
a dedicated calculation receipt screen, session persistence, sync opt-in, tighter
content security policy and the v2.0 cryptography and engine gates in `ROADMAP.md`.

## Mobile

The installable PWA is the current mobile surface. A WebView wrapper was rejected as a
browser shell rather than an app. A future native client must let the user point it at
any self-hosted instance by entering its URL and that instance's own credentials; it is
not part of the v2.0 scope.
