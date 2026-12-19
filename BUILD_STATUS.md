# Build status

## Phase 1 complete · 2026-12-19

The root is an npm workspace and local Git repository on main. The client provides an editorial preview, live health indicator and retry. Express provides public liveness and a JSON 404 response. Environment examples, ignore rules, CI configuration and engineering docs are present.

### Verified locally on Windows

- Node 22.21.0, npm 10.9.4 and Git 2.51.2.windows.1. npm 10 encountered an internal edgesOut error resolving Vitest. A temporary npm 11 invocation resolved the patched version. Global npm was unchanged. Use the lockfile for repeat installs.
- npm install completed. npm audit reported zero known vulnerabilities. npm ci --dry-run --offline --no-fund --no-audit completed with npm 10. A clean installation was not exercised.
- npm run check passed after fixing font imports. ESLint passed, two Vitest component tests passed, one Node HTTP integration test passed and Vite built client/dist. The component tests exercise retry and unexpected service data. The integration test covers health and unknown routes.
- npm run dev started both apps. HTTP checks of the Vite root and main module returned 200. Direct port 3000 and proxied port 5173 GET /api/v1/health both returned 200 with status ok and service rehearsal-api.
- git check-ignore confirmed local environment files are excluded. Both examples appear in Git status.

### Boundaries

No browser-based end-to-end or visual inspection, hosted CI run or deployment. GitHub Actions is configured for public repositories only. No credentials, billing, database, live LLM, user accounts or interview workflows are configured. No unresolved local build blockers. Hosting eligibility and quotas must be rechecked before integration.

Stop here until another phase is requested. See ROADMAP.md for suggested sequencing.
