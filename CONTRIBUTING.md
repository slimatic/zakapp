# Contributing to ZakApp (Project Ikhlas)

Thank you for your interest in contributing to ZakApp! We are building the open-source **Privacy-First Wealth & Zakat Vault**.

Our mission is to help Muslims fulfill their religious obligation with accuracy, privacy, and peace of mind.

## ⚠️ The "Zero-Knowledge" Mandate

**CRITICAL**: Every line of code you write must adhere to our Privacy-First architecture.
- **No Private Data on Server**: We NEVER transmit unencrypted financial values (account balances, gold weights, crypto holdings) to the server.
- **Local-First Logic**: All Zakat calculations must run **entirely in the browser** (Client-Side). The server is only for syncing end-to-end encrypted blobs.
- **Web Crypto API**: Use `window.crypto.subtle` for all encryption operations. Never roll your own crypto.

If a PR violates these rules, it will be rejected immediately.

## 🛠 Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Database**: [RxDB](https://rxdb.info/) (Client-side NoSQL with SQLite WASM)
- **State**: Zustand + TanStack Query
- **Styling**: Tailwind CSS + "Ikhlas" Design System

## 🚀 Getting Started

1.  **Fork & Clone**:
    ```bash
    git clone https://github.com/your-username/zakapp.git
    cd zakapp
    ```
2.  **Install All Dependencies**:
    ```bash
    npm run install:all
    ```
3.  **Run Development Environment**:
    ```bash
    npm start
    ```

For the exact install order CI uses, the per-package test commands and the test
database setup, see `AGENTS.md` and `docs/testing.md`.

## 📝 Development Guidelines

### 1. Code Style
Formatting is enforced by Prettier and the ESLint config in each package. Follow
the surrounding code: 2 spaces, strict TypeScript, and avoid `any` where a real
type exists.

### 2. Implementation Flow (The "Architect" Workflow)
When building a new feature (e.g., "Silver Calculator"):
1.  **Define Schema**: Create the RxDB schema in `client/src/db/schema`.
2.  **Define Types**: TypeScript interfaces.
3.  **Core Logic**: Write pure, testable functions in `src/core/calculations`. Use `decimal.js` for math.
4.  **UI**: Build accessible components in `src/components`.

### 3. Fiqh Compliance (The "Faqih" Rules)
Zakat is a religious duty with specific rules.
- **References**: All calculation logic must cite a simplified Fiqh source (e.g., Simple Zakat Guide).
- **Madhab Support**: Where opinions differ (e.g., Jewelry Zakat), implementing toggles for Hanafi/Shafi'i views is preferred.
- **Precaution**: Do not settle a disputed question in code. Present the options, cite the source, and leave the choice to the user or their scholar.

### 4. Accessibility & Design
- **WCAG 2.2 AA**: All forms must be keyboard accessible and screen-reader friendly.
- **Trust Indicators**: Display "Encrypted on Device" badges near sensitive inputs.
- **Mobile First**: Design for small screens first.

## 🧪 Testing

We require high test coverage, especially for calculation logic. Run the package
you touched; `npm test` at the root runs all three suites.

```bash
cd server && npm test
cd client && npm test
cd cli && npm test
```

The server suite needs `TEST_DATABASE_URL`; `docs/testing.md` explains the
`database is locked` failure and the correct setup.

## ⚖️ License

By contributing, you agree that your contributions will be licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**.
