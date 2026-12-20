# Build status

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

See docs/DEPLOYMENT.md for setup and release checks. Stop after Phase 2.
