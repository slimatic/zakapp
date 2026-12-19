# Project Ikhlas Roadmap

ZakApp is a privacy-first, local-first zakat application. This file is the single
forward-looking plan. `CHANGELOG.md` records what shipped; `docs/RELEASE-CADENCE.md`
records the release process and lunar anchors.

**Current cycle:** Rajab 1448, target 2026-12-10.
**Next:** Sha'ban 1448, target 2027-01-09; Ramadan 1448, target 2027-02-08.

A release anchor starts preparation; it does not authorise shipping with a red suite
or an untested upgrade path. Data safety outranks the date.

## Released

- `v1.3.3` — link fix, dead-code removal and documentation pass (2026-12-07)
- `v1.3.2` — rate limiting and static-analysis findings (2026-11-28)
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

## Rajab 1448 — 2026-12-10 (current)

*Goal: a thin, honest release of work already merged, and documentation that tells
the truth.*

- [x] **v1.3.3**: cut from `develop` with the base-image and dependency refreshes
  already merged, plus the corrected roadmap and documentation pass. No feature
  scope.
- [x] **Docs truth pass**: rewrite `.github/workflows/README.md` to the four real
  workflows; correct the README version badge and hero; remove Next.js from
  `CONTRIBUTING.md`; replace the published production hostname examples with
  placeholders; delete the retired agent-scaffolding record and prune the
  superseded report layer.
- [x] **Release log**: backfill v1.0.0–v1.3.2 and add the Ramadan and Shawwal
  anchors to `docs/RELEASE-CADENCE.md`.

## Sha'ban 1448 — 2027-01-09

*Goal: numbers a user can verify, and a smaller repository.*

- [ ] **v1.4.0 — nisab and methodology correctness**: honour the existing
  `tola` / `aaoifi` preference on every surface (settings, calculation, query key,
  tests); keep `tola` the default so an existing obligation does not move.
  Reconcile the 85 g / 87.48 g contradictions in `client/src/data/methodologies.ts`
  and label both conventions with their sources. Scholar review before merge.
- [ ] **Calculation receipt inputs**: extend the existing encrypted
  `calculationDetails` with a schema version and the frozen nisab price, gram
  convention, FX rate and source, and exclusion list. No new model, no new PDF
  surface; old records render as "inputs not recorded".
- [ ] **Accessibility fixes**: correct `Button` `type`/`disabled` semantics;
  associate field errors with their controls; replace the four hand-rolled
  overlays with `ui/Modal`; raise the input border to 3:1 contrast. Add a
  real-browser axe check for `/nisab-records` and `/analytics`.
- [ ] **Repository reduction**: remove the dead dashboard, analytics, reminder and
  export component stacks; delete one-off probe scripts; merge the duplicate
  import/export screens and the two Hijri conversion services. Each deletion its
  own PR with its tests, and no deletion of `shared_local.ts`, the encrypted-column
  helpers, the dynamic PDF import, or `/api/zakat/*`.
- [ ] **Documentation structure**: five docs groups (`start`, `using`, `reference`,
  `project`, `archive`), governance files stay at the root, one index. Lower the
  doc-count gate in the same commit as the merge.

## Ramadan 1448 — 2027-02-08

*Goal: Arabic-first, offline-capable, payment-ready before the month begins.*

Tag window: 2027-02-04 to 2027-02-06. Freeze on 2027-01-25. If a migration is not
proved, the feature is cut, not the test.

- [ ] **v1.5.0 — Arabic UI and RTL**: complete the `ar` locale for onboarding,
  assets, calculator, records and payments; finish logical-property spacing.
- [ ] **Offline calculation with provenance**: calculate from the last successful
  nisab response, stamped with its timestamp and source; allow offline drafts but
  require acknowledgement before finalising. Never present a bundled price as current.
- [ ] **One-tap year record**: hawl statement plus payment summary as one PDF,
  including nisab basis, methodology, price source and per-asset rulings where
  stored. Verify with the service worker controlling the origin.
- [ ] **Payment continuity**: payment quick-add with asnaf default only when the
  user chooses it, and a paid/remaining badge computed in the obligation currency.
  Label it arithmetic, not proof of discharge.
- [ ] **Reminders**: lead-time setting (30/14/7/1 days) and local notifications.
  No server-side email fallback before v2.0; the settings blob is encrypted and
  the server cannot read it.
- [ ] **Ramadan dashboard card**: due, paid, remaining and hawl status on one
  printable screen.

## Interface workstream — minor release

User-visible and backward compatible: no stored format, API or migration change. It ships
in a minor release, not as a v2.0 gate, and does not wait for the v2.0 cryptography and
engine work. Target to be set after Ramadan; the first slice is implemented. Direction:
[docs/plans/2026-12-18-v2-interface-direction.md](docs/plans/2026-12-18-v2-interface-direction.md).

- [x] **Navigation and information architecture**: Home, Wealth, Zakat and Payments lead;
  Tools, Learn and You group the rest; the five-item mobile bar opens a grouped drawer;
  the sidebar starts at 768px; operator entries stay out of non-admin navigation.
- [x] **One obligation state**: hero, hawl chip and next-step card read one derived figure;
  a recorded year keeps its stored amount; unknown is not zero; the dashboard shows a
  setup checklist instead of an auto-redirect.
- [x] **Onboarding basics**: main landmark, h1, progressbar semantics, Back on every step,
  a styled skip dialog, and the canonical engine on the final step.
- [x] **Accent and theme tokens**: warm burgundy primary and focus ring in Nur (`#6F2537`,
  tuned from `#660033`) and a lifted burgundy in Qamar, with gold kept as the brand role
  there; warning tokens stay amber; contrast is checked per surface.
- [x] **Trust copy and source guards**: accurate "encrypted on your device before sync"
  wording in auth, privacy, help and migration; a source check rejects banned claims;
  English and Arabic key parity is enforced.
- [x] **Dead presentation code**: legacy colour ramps, the dark-mode retrofit, the
  background sync module, History and unused UI primitives removed.
- [ ] **Finish the remaining primary screens** to the same system: Payments, Zakat year
  records with the calculation receipt, Calculator, Settings and the footer.
- [x] **Route chunk prefetch** for the primary destinations after the first screen settles,
  so the first navigation does not wait on a download.
- [ ] **Home finish**: recent payments, and resumable setup progress on the checklist.
- [ ] **Verification**: axe and viewport smoke at 320, 390, 768 and 1440 in both themes and
  RTL, wired into the browser checks.

## v2.0 — entry criteria, not a date

A major version is earned by a breaking change that cannot be expressed additively,
not by a marketing calendar. All five gates must hold:

1. **One calculation engine.** The client calculator and server engine consume one
   canonical rule-set in `shared/`; a parity table covers every school, nisab basis
   and debt-deduction scope. Server routes become adapters.
2. **Versioned cryptography.** A `ZK2` envelope carries its algorithm, KDF
   parameters and key identity; KDF parameters are stored per vault; `ZK1` remains
   readable; a rekey drill has been run on a realistic vault and measured.
3. **Legacy data closed out.** Pre-RxDB plaintext rows are drained, or an export
   and cutover date is published. "Everything is encrypted" is never claimed for
   rows that are not.
4. **A justified break.** The breaking item cannot be additive; the additive
   alternative was written down and rejected; a one-way migration exists with an
   export the user can run first and a restore rehearsal on a production copy.
5. **A safe runway.** Scope is frozen two lunar months before the tag; `1.x`
   receives one further security release after the branch cut.

Candidate headlines: `ZK2` envelope and KDF agility; one rule engine; retirement of
the legacy plaintext tables. Household sharing is **not** a v2.0 candidate: it needs
a multi-recipient key design, revocation and a threat model.

## Decisions

These were open in the previous roadmap. The decision is recorded here so the same
question is not reopened by accident.

### Interface direction and accent

**Decision:** the interface is a zakat-first record, not a wealth-management dashboard.
One obligation state feeds the hero, the hawl chip and the next move; unknown is never
shown as zero; an empty account gets a setup checklist, not a redirect. The accent is a
token pair, not a component colour: Nur uses warm burgundy `#6F2537` for `--primary` and
`--ring`, Qamar uses a lifted burgundy with a separate lighter ring and keeps gold as its
brand colour, `--chart-2` follows the accent, and warning tokens stay amber. Trust copy
states what the code does. The full direction is in
[docs/plans/2026-12-18-v2-interface-direction.md](docs/plans/2026-12-18-v2-interface-direction.md).

### Nisab grams

**Decision:** the app offers both verified conventions as an explicit user setting,
with `tola` as the default for existing users. It does not infer the pair from the
school until a scholar has reviewed the per-school mapping.

- Hanafi: 87.48 g gold / 612.36 g silver — 7.5 / 52.5 tola at 11.6638 g; attributed
  to Mufti Muhammad Shafi (Deoband) and the Jamiatul Ulama KZN in Joe Bradford's
  *Simple Zakat Guide*.
- Jamhur / modern: 85 g gold / 595 g silver — 20 mithqal at 4.25 g and 200 dirham
  at 2.975 g; described as the view of most modern scholars by the Jordan General
  Iftaa' Department (fatwa 854) and adopted by AAOIFI Shari'ah Standard 35 and
  ZATCA.

Both are legitimate; the choice moves the obligation threshold by about 2.8%.
Which convention a person follows is a personal or scholar decision. The app
computes and cites; it does not rule. The previous claim that Morocco and
Al-Azhar formally adopt 85/595 could not be retrieved and has been removed.
See `docs/plans/methodology-audit-2026-09-25.md` §3.2.

### Two rule-sets

**Decision:** one canonical rule-set lives in `shared/`; both the client calculator
and the server engine consume it, and the server routes become adapters. A parity
test across schools and nisab bases gates the change. This is an engineering
decision; the content of the rules remains subject to scholar review.

### Snapshot base

**Decision:** snapshots are an analytics surface, not an obligation surface. The
stored `zakatDue` must either come from the canonical calculator or be labelled
non-authoritative and removed from every obligation display. Summing raw asset
values with no zakatability rules, liability deduction or currency normalization is
not a zakat base.

### Legacy plaintext data

**Decision:** publish an export path and a cutover date before v2.0. No silent
claim that all stored rows are encrypted, and no deletion of a legacy account
without a tested restore.

### Family pooling

**Decision:** deferred to v2.x. It requires multi-recipient key exchange,
revocation and re-encryption; a shared login or server-side decryption would
collapse the privacy model.

## Security and cryptography

The current client vault is PBKDF2-HMAC-SHA256 (600,000 iterations) to AES-256-GCM,
stored as an unversioned `ZK1:<iv>:<ciphertext>` string. Some legacy server-side
ciphertext predates the current authenticated format. TLS terminates at Caddy; the
public edge is Cloudflare.

**Do now, in order:**

- Add `ZK2`: base64url header with algorithm, KDF parameters and key id, plus
  optional AAD binding to collection, record id and field. Keep `ZK1` readable.
- Store KDF parameters per vault instead of hardcoding them in three call sites.
- Bind ciphertext to its row with AAD; re-encrypt legacy values on next write.
- Inventory legacy server-side ciphertext and retire the old decrypt path after
  migration, never before.
- Run the existing `VaultRekey` path as a measured drill before calling it a
  migration tool.
- Verify the origin's TLS hybrid group (`X25519MLKEM768`) and pin the reverse-proxy
  image; do not leave internal on-demand certificates as the production answer.
- Make `npm audit --omit=dev --audit-level=high` and the CodeQL analyze step
  blocking before v2.0; keep dev-dependency findings report-only.

**Post-quantum stance:** AES-256-GCM already retains roughly 128-bit security
against Grover; do not PQ-wrap stored rows and do not ship a wasm PQC dependency.
The harvest-now-decrypt-later exposure is the login and key-derivation path, the
plaintext backup export, and legacy plaintext rows — not the `ZK1` blobs. Transport
PQ is already available at the edge (RFC 10024, `X25519MLKEM768`); browser WebCrypto
does not yet expose ML-KEM. Revisit a ML-KEM-768 wrap of a future data-encryption key
when WebCrypto ships it, and treat NIST IR 8547's 2030/2035 deprecation dates as the
planning horizon.

## Backlog

Unscheduled work, with the decision or evidence it is waiting on.

- **Strict Decimal typing** — 83 money-typed fields in `shared/src` still use
  `number`; introduce one branded type and a lint gate before widening.
- **Login key derivation** — separate the authentication secret from the vault key
  so the server never receives the key-derivation input; prototype and dual-accept
  during migration.
- **Session tokens** — move refresh tokens to httpOnly cookies and add a durable
  token version for revocation.
- **Rate limiting and IP trust** — verify the client IP behind the edge proxy;
  key login by IP and account; add lockout and prune the limiter map.
- **Database service access** — require authenticated access to the sync database with
  a strong secret and no shipped default credentials.
- **Origin matching** — use parsed hostname equality rather than substring or
  wildcard matching.
- **Request limits** — default JSON to 1 MB; raise only on sync and import routes.
- **Mixed-currency totals** — never show `0` for a non-empty portfolio; show
  per-currency subtotals and excluded rows, and block finalisation until rates are
  known or a dated cached rate is accepted.
- **Service worker** — purge the API cache on logout; verify the served chunk
  carries the new version before announcing a release.
- **Performance** — memoise the auth context value; measure the entry chunk after
  the build is reproduced; fix or delete the Lighthouse config; batch the
  historical backport inserts.
- **Dead build scripts** — `scripts/build.sh` and `scripts/setup.sh` reference
  removed `backend/` and `frontend/` directories.
- **Dependency and container cadence** — keep base images pinned; keep the
  four-workflow set (`test`, `security-scan`, `docker-hub`, `deps-published`)
  accurate.
- **Family pooling** — v2.x, after the key design.

## Archive

Phases 1–10 delivered v0.1 through v1.0.0. They are closed; completed work is
recorded in `CHANGELOG.md` and git history. No unchecked box remains here.

<details>
<summary>Phase history (v0.1–v1.0.0)</summary>

- **Phase 1 — Security and compliance:** secret purge, history scrub, 401k net
  withdrawable logic, precise Hijri calendar.
- **Phase 2 — Local-first architecture:** RxDB with sqlite-wasm, calculation logic
  ported to pure TypeScript, password-derived vault key.
- **Phase 3 — UI, UX and trust:** semantic HTML, ARIA labels, donut charts,
  encrypted-locally badges, Nur and Qamar visual identity.
- **Phase 3.5 — Analytics:** wealth trend, due-versus-paid, recipient
  distribution, asset composition, mobile chart polish.
- **Phase 3.6 — Reporting:** client-side PDF, hawl statement, payment summary,
  methodology report.
- **Phase 4 — Open source polish:** AGPL headers, dead-file removal, contributor
  guide, architecture documentation.
- **Phase 5 — Multi-device sync:** RxDB replication, encrypted host-proof
  hosting, last-write-wins conflict handling.
- **Phase 6 — Performance and privacy:** live replication, secure remote purge,
  offline caching.
- **Phase 7 — v1.0 onboarding:** knowledge hub, onboarding wizard, terminology
  tooltips, next-action cards, dual calendars, profile persistence.
- **Phase 8 — Pre-launch cleanup:** structured logging, Decimal.js, large-file
  splits, unused-import removal, TODO cleanup.
- **Phase 8.5 — Stability:** migration-safety gate, password reset, durable
  sessions, Hijri release cadence.
- **Phase 8.6 — Security and dark mode:** dependency sweep, Ikhlas Night, hawl
  milestones, a11y suite, first multi-madhab work.
- **Phase 9 — Technical debt:** server tests moved to vitest; remaining Decimal
  typing and build-script items moved to the backlog above.
- **Phase 10 — v1.0 release:** branch reconciliation, atomic dev deploy, runtime
  config, canonical asnaf vocabulary, nisab basis, docs reduction.

</details>

## Working agreement

- A phase section is removed or archived when it closes. `Current` means this
  cycle only. Nothing unchecked is left in the archive.
- Every backlog item names the decision or evidence it is waiting on.
- Every release carries a migration path, a tested backup and a rollback.
- Fiqh questions go to a qualified scholar before code; the app cites sources and
  records the user's choice, and never issues a ruling.
