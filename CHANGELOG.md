# Changelog

## Unreleased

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
