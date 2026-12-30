# Build status

## Phase 6B · Atlas startup

Frontend startup follow-up. Added bounded session restoration only. On temporary ports with the root dev scripts, Atlas cold start reached direct and proxied readiness (200) and an anonymous check returned 401. In a separate isolated MongoDB test with a synthetic cookie and delayed backend, the open Chrome tab restored the profile after four proxy 500s and one 200. No manual retry. Original listeners preserved. npm run check passed lint, 33 client and 51 server tests and the production build.

Recovered the development diagnostics. One stranded npm tree had Vite and an idle watcher without an API child. Stopped only that confirmed tree. Six short-budget probes failed before indexes with network timeout or server selection errors including ECONNRESET. SRV and TXT resolved. A longer-budget connection plus indexes took 8.739 seconds. Added SRV-only startup budgets and one selective retry. Pending workflow restarts, synthetic QA and final checks.

## Phase 6A · v1.0.0 candidate

Feature freeze on feature/advanced-ai-interviews at 8d3a0de. Baseline npm run check passed 29 client and 47 server tests, ESLint and Vite. npm audit returned zero advisories and npm ci --dry-run accepted the lock. Chrome network log and Vite preview both confirmed a missing /favicon.ico. Single-origin hosting and final verification in progress.

Checkpoint 2. Added favicon, optional built UI serving, explicit proxy trust and regression coverage. Final npm.cmd run check passed 29 frontend and 48 backend tests, lint and production build. Main JS 96.36 kB gzip, practice 16.53 kB gzip and CSS 8.47 kB gzip. Lazy extraction worker 160.57 kB, PDF modules 508.44 and 1268.80 kB uncompressed. No bundle speedup claimed. Chrome verified journeys A–F with synthetic data and explicit mock AI. Vite proxied health, readiness, registration, onboarding, a complete guided interview and report. Closed the HTTP listener and Mongoose connection, then recreated Express and reconnected to the same disposable mongod using the built client. Sign-in restored name, goal, theme and photo revision. Mock interview pause, refresh, saved draft, resume and completion passed. Mobile DOCX save/reload/delete and PDF edit, project selection, adaptive follow-up and completion passed. Topic practice, history, analytics and achievements showed 16 submissions, three full interviews and 140 XP. Captured synthetic screenshots at 390 px dark and 1366 px light. The favicon returned 200 then 304. The anonymous session probe returned 401 as expected and a deliberate missing API path returned 404. No recurring asset error.

Journeys G and H passed through isolated API tests covering stored answers, retry, unchanged XP, one result, duplicate denial and owner separation. QA services were closed. No tests used the personal database. **Local startup blocker:** Windows reported an unexpected MongoDB service exit (7034, service code 1067) during the verification window. Cause undetermined. Start-Service could not open the service with available permissions. An administrator should start the existing MongoDB service and check its logs if it exits again. Do not reset data. This app restart did not restart Windows MongoDB or exercise host termination signals. Real inference, remote CI, hosted proxy identity, production authentication and backup restore remain open. See [release checklist](docs/RELEASE.md) and [interview guide](docs/INTERVIEW_GUIDE.md).

## Phase 5.5A · Local AI, resume preparation and adaptive interviews

Baseline on feature/advanced-ai-interviews passed npm.cmd run check with lint, 24 client tests, 40 server tests and Vite build. Phase 5 is present. Extend the existing loopback llama.cpp adapter. No local inference service or model detected. Live quality checks pending. Keep personal MongoDB and server/.env untouched.

Checkpoint 1. Loopback configuration, optional saved profile, adaptive session guard, browser extraction and setup review implemented. Original 40 backend tests passed. Pending document and session regressions, Chrome checks, documentation and final build.

Checkpoint 2. Focused synthetic extraction and review tests passed 4/4 after selecting the legacy PDF.js build for Node 22. The new adapter and ownership tests passed. The first adaptive test exposed mock dispatch treating follow-ups as evaluations. Dispatch corrected, regression confirmation pending.

Checkpoint 3. Chrome parsed both synthetic PDF and DOCX. Added first-upload dependency optimization and explicit worker result types after reproducing a Vite reload and PDF readiness event. Found a successful resume save treated as an error by the shared response validator. Added a dedicated contract and regression test.

Checkpoint 4. Seven targeted server checks passed including follow-up replacement, duplicate prevention, lease recovery, failure fallback, isolation and fake llama.cpp transport. Chrome at 360 px dark and 1366 px light verified file extraction, edit, exclusion, save, reload, delete, mock personalized generation, persisted follow-up, History, analytics, achievements, theme and avatar management with an isolated backend restart. Final verification below.

Final npm.cmd run check passed ESLint, 29 React and document tests, 47 server tests (76 total, 0 failures) and production build. The app's main JavaScript is 96.36 kB gzip. The document worker and PDF.js chunks load separately. No service, key or model enabled. Real inference quality, structured output behavior with actual weights, factual accuracy and latency remain open. See [setup and synthetic verification matrix](docs/RESUME.md). Production rollout and Phase 5.5B remain outside this checkpoint. Chrome also passed against Vite preview of the production bundles, including both file formats, paste, save and delete, follow-up refresh and history. An initial anonymous session probe returned the expected 401. Chrome also logged an unattributed 404, with no failed app requests identified in the page response trace. Temporary preview, QA API, browser and isolated database were closed.

## Phase 5 · Premium UI and accessibility

Baseline on feature/premium-ui passed lint, 16 React and 38 server tests and Vite build. Main JS 91.04 kB, practice JS 9.85 kB and CSS 5.54 kB gzip.

- [x] Avatar storage, weekly goals, XP and badges
- [x] Theme, navigation, public pages and controls
- [x] Authenticated screens, feedback, history and profile
- [x] Browser review, accessibility, regression, documentation and cleanup

### Final UI review · 2026-12-22

- Reproduced the unfocused skip link in a scrolled full-page capture only when reverting to offset-only positioning in Chrome. Kept the existing clipping rule and stopped automatic focus on initial load. Setup and report both passed first Tab, visible focus, Enter to main content and unchanged page height.
- Chrome at 100% zoom checked setup, report, dashboard, analytics and achievements at 360, 390, 768, 1024 and 1440 px in both themes. No page or tested control overflow. Trend labels now stay at 14 px. Verified keyboard and click selection of recorded mock scores.
- Registered a QA account, edited its profile, goal and photo, signed out, stopped Express and launched it in a new Node process against the same isolated MongoDB instance. Sign-in restored the same account, name, skills, goal and photo. Replacement, removal and theme persistence passed. Two complete five-answer interviews plus one practice answer produced 95 XP, two earned badges and 11 answers against a goal of 3. Repeating completion did not duplicate credit.
- Final `npm.cmd run check` passed lint, 24 React tests, 40 server tests and the production build. Gzip sizes were 96.31 kB main JS, 12.69 kB practice JS and 8.31 kB CSS. Temporary browser, app servers and isolated MongoDB closed.

### Initial Phase 5 results

- The original attachment deferred dark mode, uploads and gamification. The expanded request authorized all three, including minimal account and analytics additions. No interview schema, scoring, authentication or provider changes. No dependencies, external storage or paid services added.
- Final npm.cmd run check passed ESLint, 20 React and 40 server tests and the Vite production build. Added theme, photo validation and ownership, password visibility, chip controls, UTC milestones, XP replay and deletion checks. The first frontend run exposed a missing-name fallback and later slow initialization. A local memory server also missed its startup deadline. Two Vitest workers and a 60-second isolated database startup budget reduce contention. Application database timeouts are unchanged.
- Vite gzip sizes changed from 91.04 to 96.30 kB for the main JS, 9.85 to 12.34 kB for the practice chunk and 5.54 to 8.15 kB for CSS. A small synchronous theme bootstrap is copied separately.
- Chrome with isolatedMongo() and explicit mock AI verified direct and proxied health, readiness, signed-out denial, registration, onboarding, sign-in, sign-out, session restoration, theme selection, mobile drawer dismissal and focus return, photo crop, replacement, persistence after refresh and removal, profile edits and weekly goal persistence. Checked guided feedback, completion, reports, search and reset, timed mock answer concealment, saved draft after refresh and resume, practice, charts and badges. Two fully answered five-question interviews and one individual practice submission returned 95 XP.
- Reviewed desktop light and mobile dark screenshots of 16 primary screens. Fixed wrapping chip controls, hidden skip link placement, score-ring styling, focus in the question panel, synchronized theme controls and clearer empty activity tracks. Dashboard horizontal fit checked at 360, 390, 768, 1024, 1366, 1440 and 1920 pixels. Also checked 150% dashboard CSS zoom, reduced-motion emulation, a 360 × 440 editor viewport and the weekly-goal status notification. The test browser and temporary servers were closed. Token contrast checks on base, surface, peach and sage backgrounds found at least 4.89:1 for normal text and 3.05:1 for control boundaries. This is not a full WCAG audit.
- See [experience rules](docs/EXPERIENCE.md) and [roadmap](ROADMAP.md). Phase 5 covers premium responsive UI, accessibility, dark mode, profile photos, weekly goals and activity achievements. Phase 5.5 is planned for eligible free-tier live AI integration, resume parsing and resume-based questions, voice interviews, optional webcam interviews, opt-in leaderboards and adaptive questions. Phase 6 covers integrated testing, security and privacy review, live AI verification, optimization, eligible free deployment, professional documentation and portfolio preparation. No later-phase implementation or deployment without a new request.

### Remaining verification

Live AI, persistent development database restart, hosted checks and earlier deployment findings remain open. Real touch keyboards, assistive technology, cross-browser testing and production access controls still need review. The screenshots are local QA artifacts outside the repository.

## Phase 4 · Functional application · 2026-12-21

Baseline on feature/interview-engine passed npm run check (9 client and 25 backend tests, lint and build). Isolated Chrome passed registration, preferences, refresh, AI preview, sign-out and sign-in. Direct and Vite health and readiness returned 200. Anonymous account access returned 401.

- [x] A. Session storage and lifecycle
- [x] B. Protected APIs and AI integration
- [x] C. Onboarding, dashboard and setup
- [x] D. Workspace and drafts
- [x] E. Feedback, reports, history and practice
- [x] F. Analytics and recommendations
- [x] G. Regression, documentation and cleanup

### Phase 4 verification

- npm.cmd ls --depth=0 and npm.cmd ci --dry-run --offline --no-fund --no-audit passed. No dependency or lockfile changes. The dry run checks the installation plan only.
- Final npm.cmd run check passed ESLint, 16 frontend tests, 38 backend tests and Vite production build. Isolated API coverage includes replay and concurrent submission, 15-question mixed generation and recovery, expiry, privacy, deletion, analytics and restarting the Express app and database connection against the same disposable MongoDB instance. Account, CSRF, revocation and AI preview checks still pass.
- Automated Chrome journeys A–F passed with mock AI and isolated data. Registered and completed onboarding, finished five guided questions and checked analytics, logged in and finished a delayed-feedback interview across pause, refresh and draft recovery, practiced SQL, checked history, denied another account access, and retried a failed evaluation after reload without double counting. Direct and proxied health and readiness returned 200, anonymous auth/me returned 401.
- Dashboard horizontal fit checked at 360, 390, 768, 1024 and 1440 pixels. Setup, workspace, report and analytics checked at 360, history at 390. Included a keyboard focus check and reduced-motion browser setting. A stale draft write after submission was fixed and retested with no conflict responses.
- Final handover added an isolated HTTP regression for stale evaluation recovery through history. Two simultaneous retries yielded one success, one conflict and a single provider call. Corrected the singular streak and weekly activity labels seen in the Chrome review and checked them in the dashboard component test.
- Git diff whitespace and targeted secret scans of source and generated JS passed. Real environment files remain ignored. Verification used temporary HTTP listeners and disposable databases. The original MongoDB Windows service was left alone.

### Phase 4 boundaries

See [engine rules](docs/INTERVIEWS.md). The AI preview remains temporary. Interview and practice records persist in MongoDB. Simulated scores are shown separately and excluded from live averages and performance-based recommendations. A full manual restart on the persistent database, comprehensive accessibility review, clean hosted CI, live inference, large-account performance and all earlier open deployment checks remain pending. Process-local counters reset on restart. Abrupt exits may lose unsaved edits. Timer deadlines run while paused. No deployment, live provider activation or Phase 5 work.

## Phase 3 · AI provider infrastructure

The signed-in preview supports technical, HR, behavioral and situational questions with structured feedback. Mock mode is enabled by default. Local Ollama and llama.cpp adapters use their documented REST interfaces. No AI credentials, live local model, paid hosting, database migration or new package was needed.

### Verified locally

- Before implementation npm run check passed lint, 6 frontend tests, 11 backend tests and the production build. Isolated Chrome verified authentication and profile persistence across refresh. Health and readiness returned 200 directly and through Vite, and anonymous /auth/me returned 401.
- Phase 3 npm run check passed lint, 9 frontend tests, 25 backend tests and the Vite production build. Tests cover validation, ID ownership, privacy, CSRF, failure recovery, timeouts, budgets and mock labeling. Both provider transports used fake fetch only.
- Chrome on isolated Vite, Express and MongoDB verified registration, saved preferences, refresh, technical and HR mock generation and evaluation, 360px horizontal fit, logout and login. The QA processes closed. The persistent development database was not used for automated testing.

### Remaining work

No live LLM output, model quality, external free tier or hosted deployment has been verified. Provider counters and private question keys are process-local. Mock scores must stay out of analytics. See [AI documentation](docs/AI.md). The Phase 2 open audit items below remain outstanding. The full session workflow was deferred to Phase 4.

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
