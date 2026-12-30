# Changelog

## Unreleased

### Phase 6B

- Added a bounded initial session check with accessible startup feedback, automatic recovery from temporary proxy failures and manual retry after exhaustion.

- Added sanitized development startup diagnostics, longer SRV connection budgets and one bounded retry for selected transient failures. Standard URI timeouts, index requirements, authentication and ports are unchanged.

### Phase 6A

- Added an explicit favicon, optional same-origin static hosting with SPA refresh support and opt-in single-hop proxy configuration.
- Protected local document and model artifacts, checked XP after evaluation retries and documented v1.0.0 release gates and interview preparation.

### Phase 5.5A

- Added private, editable resume preparation in interview setup with browser-based PDF, DOCX and paste support, optional profile saving and selected project questions.
- Added fixed-length adaptive follow-ups with recovery. Updated prompts and local llama.cpp configuration. Live inference requires a separately provisioned model.

### Phase 5

- Preserved first-Tab access to Skip to content on direct loads. Weekly goals show the full total and surplus. Analytics now has readable scale labels and keyboard-selectable scores with UTC timestamps.

- Introduced responsive navigation, a public introduction, theme preferences, accessible controls, a focused interview view and revised reports, history and analytics. The engineering preview is available only during development.
- Added private cropped PNG photos, weekly goals and server-derived XP, levels and achievements. No changes to interview scoring or AI providers.
- Added regressions for photos, theme, visibility controls, chips, activity rewards and duplicate prevention.

### Phase 4

- Added personalized onboarding, saved preferred topics, dashboard, interview setup, drafts, save and resume, optional deadlines and single-topic practice.
- Added owner-scoped MongoDB sessions, bounded mixed generation, durable evaluation claims and targeted retries. Guided and delayed feedback use server-side visibility rules.
- Added reports, searchable paginated history, confirmed deletion, UTC activity and provider-separated analytics with deterministic practice recommendations.
- Extended prompts and mock question coverage. Added React, state, analytics and isolated API regression tests. No new dependencies or required environment changes.

### Phase 3

- Added a protected practice preview with labeled deterministic mock generation and structured coaching estimates. Questions expire and are scoped to the signed-in user.
- Added a provider interface, optional local Ollama and llama.cpp adapters, versioned prompts and rubric, schema enforcement, timeouts, retries, usage controls and metadata-only tracking. Live inference remains unverified.
- Added AI unit, isolated HTTP and React tests. No new dependencies, migrations or paid services.

### Phase 2

- Restricted the development and test API listener to IPv4 loopback. Production still accepts requests on the host port. Added regression coverage, Git exclusions for database and test output, and a deployment checklist.

- Added Mongoose persistence, a unique email index, readiness checks and graceful shutdown. Server startup now requires database and signing configuration. See README.md for first-time setup.
- Added cookie sessions, registration, login, sign-out across devices, password changes, protected profile editing and basic interview preferences. Reused the original preview and health contract.
- Added browser routing, account forms, centralized validation and error handling, isolated MongoDB tests and React authentication tests. Preserved CLIENT_ORIGIN as a fallback for CLIENT_URL.

### Phase 1

- Established the Rehearsal npm workspaces, local development commands and shared lockfile.
- Added a responsive React preview with local typography, Tailwind design tokens and live connection status.
- Added the Express v1 health endpoint, retry and API contract tests, lint, build and a public-repository CI workflow.
- Recorded product scope, module boundaries, engineering instructions and upgrade procedures.

No release or Git tag has been published.
