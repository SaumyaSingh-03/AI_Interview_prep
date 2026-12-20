# Build status

## Phase 3 · AI provider infrastructure

The signed-in preview supports technical, HR, behavioral and situational questions with structured feedback. Mock mode is enabled by default. Local Ollama and llama.cpp adapters use their documented REST interfaces. No AI credentials, live local model, paid hosting, database migration or new package was needed.

### Verified locally

- Before implementation npm run check passed lint, 6 frontend tests, 11 backend tests and the production build. Isolated Chrome verified authentication and profile persistence across refresh. Health and readiness returned 200 directly and through Vite, and anonymous /auth/me returned 401.
- Phase 3 npm run check passed lint, 9 frontend tests, 25 backend tests and the Vite production build. Tests cover validation, ID ownership, privacy, CSRF, failure recovery, timeouts, budgets and mock labeling. Both provider transports used fake fetch only.
- Chrome on isolated Vite, Express and MongoDB verified registration, saved preferences, refresh, technical and HR mock generation and evaluation, 360px horizontal fit, logout and login. The QA processes closed. The persistent development database was not used for automated testing.

### Remaining work

No live LLM output, model quality, external free tier or hosted deployment has been verified. Provider counters and private question keys are process-local. Mock scores must stay out of analytics. See [AI documentation](docs/AI.md). The Phase 2 open audit items below remain outstanding. No full interview session workflow was added. Stop after Phase 3.

## Phase 2 · 2026-12-20

Implemented MongoDB persistence, account registration and login, protected account routes, session restoration, global logout, password change, editable profile and initial preference completion. The original preview and health response remain available. No interview or AI features were introduced.

### Verification on Windows

- Baseline before implementation passed lint, two React tests, one HTTP test and the Vite build. Both health paths returned 200. Chrome rendered the original preview and retried the connection.
- Node 22.21.0 and npm 10.9.4. Clean npm ci in a separate temporary copy of the manifests and lockfile passed. npm audit reported zero known vulnerabilities after updating the test database driver.
- The original Phase 2 npm run check passed lint, six frontend tests, ten backend tests and the production Vite build. Backend tests used a separate temporary MongoDB 8.2.6 server. Covered validation, ownership, protected routes, expiry, logout replay, password changes, rate limiting, CSRF, sensitive field exclusion and disconnected readiness.
- Existing development servers reloaded the changes. Local MongoDB readiness and health returned 200 directly and via Vite. Anonymous /auth/me returned 401. No test accounts were created in the application database.
- Headless Chrome verified the live preview and sign-in navigation. On isolated Vite, Express and MongoDB instances it verified guest redirect, registration, HTTP-only cookie, logout, rejected and successful login, name and onboarding updates, reload persistence, password change, lost-cookie recovery and sign-in again. Checked horizontal fit at 360px on profile and login. Temporary servers and browser closed after testing.

### Local checkpoint verification

- Restricted the development and test listener to 127.0.0.1. Verified the running socket on port 3000, direct and proxied health and readiness (200), and anonymous /auth/me (401). The new regression test checks the loopback default and production selection of 0.0.0.0. No hosted listener was tested.
- npm run check passed lint, six React tests, eleven backend tests and the Vite production build. Chrome verified the existing preview and sign-in page and repeated the isolated account workflow above. Temporary browser, API, Vite and MongoDB processes closed. The original development stack stayed running.
- Sign-out and password changes invalidate every session via the account version. JWT and cookie lifetime is fixed at two hours by default. Activity does not extend it. See [security](docs/SECURITY.md).

### Open audit items

- [ ] Manually verify registration, profile and preference persistence across a full backend stop and restart against the same persistent local database. This has not been performed. The watcher reload and isolated browser tests do not establish this result.
- [ ] Verify production HTTPS cookie forwarding, expiry and removal through the frontend proxy.
- [ ] Verify reverse-proxy client identity and independent rate limiting. In-process counters reset on restart and clients behind a proxy can share a limit.
- [ ] Verify hosted MongoDB connectivity, index creation and persistent account operations.
- [ ] Document a no-cost backup procedure and verify recovery into a separate database.
- [ ] Confirm the hosted GitHub Actions run, including the MongoDB binary download. The workflow skips private repositories.

See the [deployment checklist](docs/DEPLOYMENT.md) and [database checks](docs/DATABASE.md) for verification steps.

### Limitations

Real Atlas credentials, remote CI and Vercel/Render HTTPS forwarding have not been exercised. CI depends on MongoDB binary availability. Proxy rate limits require review before hosting. Post-expiry detection happens on a protected request or reload. Browser session loss was simulated by clearing cookies and actual JWT expiry was tested at the API layer. Logout and password change sign out every device. No single-device session manager or automatic token renewal.

See docs/DEPLOYMENT.md for setup and release checks.
