# Project Ikhlas Renovation Roadmap

This roadmap prioritizes the transformation of ZakApp into a pro-grade, privacy-first, open-source Islamic financial platform.

## Released

- `v1.3.2` — rate limiting and static-analysis findings (2026-11-27)
- `v1.3.1` — donation page stylesheet (2026-11-24)
- `v1.3.0` — Jumada al-Akhirah 1448 (2026-11-19)
- `v1.2.1` — SQLite URL hotfix (2026-11-12)
- `v1.2.0` — payment tracking and data integrity (2026-11-11)
- `v1.1.4` — dependency and security patch (2026-11-11)
- `v1.1.3` — the key stays in the page (2026-11-04)
- `v1.1.2` — the image starts (2026-10-30)
- `v1.1.1`, `v1.1.0` — calculation integrity (2026-10-29)
- `v1.0.2`, `v1.0.1` — Rabi al-Thani 1448 (2026-10-05)
- `v1.0.0` — Nur and Qamar (2026-10-01)

The phases below record the path taken; the list above is what has shipped.

## Phase 1: Security & Compliance (CRITICAL)
*Goal: Plug security holes and ensuring Fiqh basics are correct.*

- [x] **Secret Purge**: Remove hardcoded `JWT_SECRET` and `ENCRYPTION_KEY` from codebase.
- [x] **History Scrub**: Use `git filter-repo` to remove secrets from commit history.
- [x] **Fiqh Fix**: Implement proper 401k "Net Withdrawable" logic.
- [x] **Fiqh Fix**: Replace approximate Hijri formula with precise calendar library.

## Phase 2: Architecture Flip (The "Local-First" Migration)
*Goal: Move the "Source of Truth" from Server to Client.*

- [x] **Client DB**: Initialize `RxDB` with `sqlite-wasm` adapter in the React app.
- [x] **Logic Port**: Refactor `ZakatCalculationService.ts` (Node.js) into pure TypeScript functions (`src/core/calculations/`).
- [x] **Auth Switch**: Replace JWT auth with Local-First encryption (User Password calculates Key, no server auth required).

## Phase 3: UI/UX & Trust
*Goal: Professionalize the visual language and accessibility.*

- [x] **Semantic Audit**: Replace `div` soup with `<article>`, `<section>`, `<form>`.
- [x] **Accessibility Audit**: Ensure all forms have proper ARIA labels.
- [x] **Dashboard Visualization**: Implement donut charts for Asset Breakdown.
- [x] **Trust Signals**: Add "Encrypted locally" badges near sensitive inputs.
- [x] **Trust Redesign**: Implement "Project Ikhlas" visual identity (Typography, Spacing).

## Phase 3.5: Analytics Restoration (The "Insight" Engine)
*Goal: Restore and enhance historical visualizations using Local-First data.*

- [x] **Wealth Trend**: Implement `Recharts` Area Chart for Net Worth over time (using Snapshot history).
- [x] **Zakat Obligations**: Implement Bar Chart comparing Due vs. Paid per Nisab Year.
- [x] **Payment Distribution**: Implement Donut Chart for `RecipientCategory` breakdown.
- [x] **Asset Composition**:  Integrate existing `AssetsBreakdownChart` (Donut) into Analytics Dashboard.
- [x] **Mobile Responsiveness**: Optimize chart legends and tooltips for small screens.

## Phase 3.6: Reporting & Documentation (The "Proof" Engine)
*Goal: Generate privacy-first, printable reports for spiritual and financial auditing.*

- [x] **PDF Engine**: Integrate client-side PDF generation (e.g., `react-pdf`) ensures data never leaves device.
- [x] **Hawl Statement**: Generate official "Zakat Year Record" showing Assets, Liabilities, and Net Math.
- [x] **Payment Summary**: Exportable list of payments for tax/charity verification.
- [x] **Methodology Report**: "Why this amount?" report citing specific Fiqh rules applied (e.g., "Silver Standard used", "401k Net Rule").

## Phase 4: Open Source Polish
*Goal: Prepare for public scrutiny.*

- [x] **License**: Add AGPL-3.0 headers to all files.
- [x] **Code Cleanup**: Remove dead files (e.g., `ZakatCalculationService.ts` server-side file).
- [x] **Contributors**: Update `CONTRIBUTING.md` with local-first guidelines.
- [x] **Docs**: Create `architecture.md` explaining the privacy model.

## Phase 5: Cloud Connectivity (Multi-Device Sync)
*Goal: Enable seamless access across devices without compromising privacy.*

- [x] **Replication Plugin**: Enable RxDB Replication to a secure CouchDB/GraphQL endpoint.
- [x] **E2E Encryption Layer**: Ensure all replicated data is encrypted on-device (Host-Proof Hosting).
- [x] **Conflict Resolution**: "Last-Write-Wins" merging handled by RxDB; passwords auto-heal.

## Phase 6: Performance & Privacy (The "Responsiveness" Engine)
*Goal: Ensure the app feels instant and handles data lifecycle responsibly.*

- [x] **Realtime "Live" Sync**: Replace polling-based sync with RxDB Live Replication to ensure instant data availability and reduce network overhead on navigation.
- [x] **Secure Remote Purge**: Implement authoritative deletion where "Clear Data" ensures removal from Cloud/CouchDB immediately.
- [x] **Offline Caching Strategy**: Optimize standard browser caching to prevent re-fetching static assets.

## Phase 7: V1.0 Launch Readiness (The "Onboarding" Engine)
*Goal: Remove friction for non-expert users and ensure rock-solid privacy.*

- [x] **Knowledge Hub**: "Zakat Encyclopedia" (Static & Offline-ready) accessible via Settings/Sidebar.
- [x] **Onboarding Wizard**: Interactive first-run tutorial covering Assets, Liabilities, Nisab Records, and Payments.
- [x] **Terminology Trust**: Add rich tooltips for 'Hawl', 'Nisab' with Arabic script and simple definitions.
- [x] **Dashboard Action Cards**: Replace "Smart Navigation" with simple "Next Best Action" cards (e.g., "Add Assets" if empty).
- [x] **Date Localization**: Dual display (Gregorian/Hijri) with +/- 1 day moon adjustment settings.
- [x] **Critical Hotfix**: Resolve Profile Update issue where updating the user information like Name username and email address does not persist (User Details Persistence). Improve this.

## Phase 8: Code Cleanup (Pre-Launch Polish)
*Goal: Ensure codebase is production-ready, maintainable, and open-source quality.*

- [x] **Console Cleanup**: Replace debug `console.log` statements with structured logging (20+ files identified).
- [x] **Financial Precision**: Replace `parseFloat`/`parseInt` with Decimal.js in financial calculations.
- [x] **Large File Refactors**:
  - [x] Split `AssetForm.tsx` (850 lines) into smaller components.
  - [ ] Extract modals from `NisabYearRecordsPage.tsx` (717 lines). *(tracked in #341)*
  - [x] Extract crypto/sync logic from `AuthContext.tsx` (669 lines) to `AuthService.ts`.
- [x] **Unused Imports**: Run ESLint auto-fix to remove unused imports across all files. *(completed in v0.14.0 — AST-safe via `eslint-plugin-unused-imports`, PR #335; unused-variable triage tracked in #340)*
- [x] **TODO Resolution**: Address remaining `TODO-HASH-OF-KEY` placeholders in AuthContext.

## Phase 8.5: v0.13.0 Stability Cycle (Muharram 1448 — Oct 2026)
*Goal: Ship a stability release with zero data-loss risk on upgrade.*

- [x] **Data Safety**: Remove `db push --accept-data-loss` fallback; migration-safety regression test gates every PR (#326).
- [x] **Password Reset**: Real token flow (crypto-random, persisted, emailed) + confirm-reset endpoint (#311, #327).
- [x] **Session Invalidation**: Durable `UserSession` persistence; restart-surviving refresh rejection; real logout (#312, #328).
- [x] **Release Cadence**: Hijri moon-cycle release process documented (`docs/RELEASE-CADENCE.md`).

## Phase 8.6: v0.14.0 Cycle — Security Sweep, Dark Mode & Blue-Ocean Start (Sep 2026)
*Goal: zero known prod-dependency vulnerabilities, dark mode, and the first competitive-research quick win.*

- [x] **Security deps**: server prod 7→0 vulns, client prod 10→2 (residual = react-router v7-only, #339) (#332)
- [x] **Dark mode "Ikhlas Night"**: additive class-strategy theme + header toggle, zero light-mode change (#336)
- [x] **Hawl countdown milestones**: due-soon / hawl-complete urgency on the dashboard (#337)
- [x] **#320 unused imports**: AST-safe removal, eslint configs established (#335)
- [x] **A11y suite revived**: WCAG 2.1 AA jest-axe tests + heading-order fixes (#333)
- [ ] **Blue-ocean follow-ons**: multi-madhab transparency engine, retirement-account method options, family pooling *(spec needed — see zakapp-competitive-research.md)*
- [ ] **i18n foundation** (#338)

## Phase 9: Technical Debt & Stability (Post-Launch)
*Goal: Harden the development environment and ensure long-term maintainability.*

- [x] **Unified Testing**: Migrate Server tests to `vitest` (matching Client) to remove fragile Jest/JSDOM polyfills.
- [ ] **Strict Financial Typing**: Enforce `Decimal` type across all shared interfaces to prevent `number` regression.
- [ ] **CI/CD Reliability**: Resolve `npm run build` permission issues permanently in deployment scripts.

## Phase 10: v1.0 Release Readiness (shipped 2026-10-01)

*Goal: a release-mergeable line and honest calculation surfaces.*

- [x] **Branch reconciliation**: `main` ↔ `develop` diverged by 0 conflicts; 19 Dependabot
  majors triaged (safe: vite-plugin-pwa, Prisma 6→7; unsafe: Tailwind 4 breaks the build).
- [x] **Dev deploy integrity**: `scripts/deploy-dev-site.sh` builds into `dist.next` and swaps
  atomically — a straight-to-`dist` build served HTML-for-JS for ~9s on every rebuild (#537,
  #538).
- [x] **Runtime config**: `client/public/config.js` restores `window.APP_CONFIG`, which a
  blanket `.gitignore` `*.js` rule had been excluding from the repo; login on any non-localhost
  host was broken by the resulting `localhost:3001` fallback (#532).
- [x] **Payments vocabulary**: client offered 8 non-canonical recipient categories, one of
  which (`general`) the server rejects — silently losing payments. Now the 8 asnaf of
  at-Tawbah 9:60, guarded by `check-payment-vocabulary.py` (#533).
- [x] **Nisab basis**: the modal let users pick a basis the calculation ignored; now derived
  from the school (#535).
- [x] **Doc hygiene**: `docs/` markdown 522 → 90 files; superseded archive and duplicate
  report layers purged; broken relative links 79 → 0 (#539, #540).

### Open — still pending past v1.0

- [ ] **Nisab grams, per madhab**: the code uses one global pair (87.48g/612.36g, the Hanafi
  standard) for every school, but the majority standard is 85g/595g, and the UI's own
  methodology data still says 85/595. Joe Bradford's *Simple Zakat Guide* — the source this
  codebase already cites — distinguishes them as **Hanafi 87.48/612.36** vs **Jamhur
  85/595** (adopted by AAOIFI and the Al-Azhar, Jordan, Malaysia, Morocco and KSA fatwa
  bodies). The fix is to select the pair by madhab, not to pick one. Correctness of the
  figures is a scholar question. See `docs/plans/methodology-audit-2026-09-25.md` §3.2.
- [ ] **Two disagreeing madhhab rule-sets**: the client calculator and the server engine hold
  independent per-madhhab rule-sets and can select a different nisab basis and debt-deduction
  scope for the same user. Which is canonical is a product and fiqh decision.
  (`methodology-audit-2026-09-25.md` §1)
- [x] **Invented threshold**: `server/src/services/snapshot.service.ts` no longer hardcodes
  `nisabThreshold = 7500`; it takes the threshold from the canonical nisab service and refuses
  the snapshot when the threshold cannot be determined.
- [ ] **Snapshot base**: the same service sums raw active asset values into `totalWealth` with
  no zakatability rules, liability deduction or currency normalization — its own comment says
  so. Whether that is the intended base is a calculation decision, not a code cleanup.
- [ ] **Contrast**: 7 nodes in `/nisab-records` and `/analytics` (#507).
- [ ] **CI reliability**: `Secret Detection Scan` flakes on an unauthenticated gitleaks
  version lookup (#534).
