# Rehearsal engineering instructions

## Mandatory workflow before and during every feature or fix

1. Read AGENTS.md, PROJECT_SPEC.md, BUILD_STATUS.md and relevant docs including docs/ARCHITECTURE.md.
2. Inspect the current implementation and existing tests.
3. Run git status --short --branch. Preserve unrelated changes and files.
4. Identify affected modules, API contracts, data schemas and dependencies.
5. Assess compatibility, security, privacy and cost risks.
6. Establish a focused implementation plan.
7. Make the smallest coherent change. Avoid rewrites, speculative folders and unrelated upgrades. Never remove functionality without explicit approval.
8. Add or update tests, including a regression case for reproducible bugs where practical.
9. Run existing regression tests and lint. Investigate and fix failures. Never weaken, remove, skip or mask checks to obtain a pass.
10. Verify the production build and integrated behavior. From root, npm run check runs lint, both test suites and the client build. Also exercise relevant live paths.
11. Update affected docs, BUILD_STATUS.md and CHANGELOG.md. Separate plans from shipped behavior.
12. Report changes, commands, actual results, limitations and decisions in beginner-friendly language. Never fabricate verification.

## Architecture and style

- Work from this root. Use npm workspaces with one package-lock.json. Use JavaScript ES modules, descriptive names, small focused functions, two-space indentation and existing conventions. Upgrade only for a documented reason.
- Follow docs/ARCHITECTURE.md. Keep one Express modular monolith. Separate transport, validation, business rules, persistence and provider adapters when needed. No circular dependencies, duplicated logic, microservices, Kubernetes or uncontrolled global state.
- Keep React features local. Share genuinely reusable components, design tokens, API requests, auth handling and normalized errors. No hardcoded API hosts in components. Lazy-load substantial routes where useful. Use local, default-off flags only for experiments with a stable fallback. Test both states.
- Preserve ivory, charcoal, burnt orange, muted sage, serif headings and sans-serif body. Prefer editorial layouts over repetitive cards. Avoid glass, excessive gradients and decoration. Check responsive layout, keyboard use, focus, status announcements and reduced motion.
- Preserve /api/v1 contracts. Prefer additive changes. Document impact, deprecation and migration before breaking changes. Use compatible schema defaults, versioned idempotent transformations and documented backup and rollback. Preserve accounts, sessions, feedback and analytics. Never automatically reset databases or drop collections.

## Security, cost and verification

- Zero additional cost. Before integration verify current free eligibility, quotas, usage rights, regional limits, data policy and hard spending limits. No subscriptions, paid APIs, billing, automatic upgrades or paid fallback. Stop and request permission before any destructive or potentially billable operation. Maintain the zero-cost constraint.
- Never expose or commit credentials. Only placeholders in examples. VITE_ values are public. Validate input, enforce user ownership on every protected operation, avoid sensitive logs and use safe error messages. CORS is not authorization.
- Keep provider SDKs server-side behind one interface. Separate model configuration via environment, prompts, response schemas and versioned rubrics. Include an explicitly labeled mock and isolated test data. Test invalid responses and quota failure.
- Grow unit, API integration, component and end-to-end coverage with features. Prioritize authentication, authorization, user isolation, creation, submission, evaluation, completion, resumption, progress math and error recovery.
- Keep main stable. Use feature/ and fix/ branches, conventional commits and semantic versions (major breaking, minor additive, patch fixes). Tag only verified releases with permission. Never automatically push, merge, deploy or publish. Keep CI efficient and investigate failures.

## Phase 5 and 5.5A boundaries

Phase 5 covers premium responsive UI, accessibility, dark mode, profile photos, weekly goals and activity achievements. Phase 5.5A adds browser resume extraction, reviewed private profiles, local inference configuration and optional adaptive follow-ups. Quality with a live model remains unverified. Phase 5.5B is reserved for voice, optional webcam, recording and opt-in leaderboards. Phase 6 covers integrated testing, security and privacy review, live AI verification, optimization, eligible free deployment, professional documentation and portfolio preparation. No later-phase implementation or deployment without a new request.

- Keep the public theme bootstrap synchronous. Only the appearance preference goes into localStorage. Verify dark, light, system, keyboard, reduced motion and narrow layouts. Keep the engineering preview development-only.
- Preserve the avatar-only JSON limit, authenticated owner and sessionVersion predicate. Keep files and metadata on the client. Only validated fixed-length RGB pixels may be encoded into PNG by the server. Never include image bytes in account JSON or prompts.
- XP, milestones and badges reflect saved activity. Recompute them from the owner's records and test retries, deletion and Monday UTC rollover. Never accept reward counts in writes or use simulated scores for achievements. See docs/EXPERIENCE.md.

- Read docs/RESUME.md. Keep original files in the disposable client worker. Require explicit profile save and separate approval of interview context. Do not expose resume fields through account, session or analytics serializers. Preserve the pending follow-up guard, lease recovery and same-category fixed question slots.
- Keep llama.cpp strictly on numeric IPv4 loopback with redirects disabled. Never infer quality from a health check, mock output or HTTP double.

## AI invariants

- Read docs/AI.md before changing AI behavior. Keep preview routes behind the same session, CSRF, body and usage controls as today. Use the shared AI service for generation and evaluation. Keep reference points and criteria server-side.
- Mock is the default and must stay visibly labeled. Test with injected responses and isolated databases only. No real model requests in tests or CI. Never silently switch providers. Review cost, eligibility, licensing and data processing before adding any external adapter.
- Keep untrusted fields out of system messages, enforce strict input and output schemas, and version prompts and rubrics. Do not log submitted content. Never mix fixture scores into real progress.

## Interview and analytics invariants

- Read docs/INTERVIEWS.md, docs/API.md and docs/DATABASE.md before changing sessions. Use owner-scoped queries and optimistic concurrency. No transaction requirement. Keep one request UUID per creation intent and one accepted answer per question. Never call a provider from a retryable database mutation.
- Preserve drafts on pause, server deadlines through exit, and accepted answers before evaluation. Recover stale jobs without automatic inference. Never expose mock interview review before completion, even through list, retry or analytics routes.
- Recompute totals server-side from eligible records. Keep provider and rubric groups separate and keep practice distinct. Never infer real ability from mock scores. Test stale claims, duplicate requests, expiry, deletion and cross-account denial.
- Use isolatedMongo() and explicit mock AI for API and browser journeys. Never run automated checks against normal development data. Document the difference between an isolated app restart and the manual persistent database check.

## Account and persistence invariants

- Preserve GET /api/v1/health and use /ready for database readiness. Inspect ports 3000 and 5173 before starting servers. Respect existing watchers. Close only processes started for the task.
- Preserve server/.env. First-time local setup uses node server/scripts/setup-env.js. Never print real secrets. Test against isolatedMongo() only, never a configured application URI.
- Keep session tokens in HTTP-only cookies. No Web Storage or JWT in response bodies. All write routes require the trusted Origin, X-Rehearsal header and strict JSON. Reuse the API security middleware and requireSession. Derive ownership from req.identity._id, never from form fields.
- On account changes preserve the sessionVersion predicate and atomic invalidation. Use publicUser to serialize accounts. Keep password hashes and internal version fields private. Preserve the logout-everywhere behavior unless a documented migration explicitly changes it.
- Recheck profile refresh, failure recovery, account isolation, CSRF, cookie flags, expired and revoked tokens. Confirm the production proxy and rate-limit client identity before any approved public deployment.
