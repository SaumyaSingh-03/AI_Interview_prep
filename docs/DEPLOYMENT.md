# Local development and deployment boundaries

See [Windows llama.cpp and document setup](RESUME.md). AI_BASE_URL is server-only, with an optional numeric IPv4 loopback port for llama.cpp. Keep the runtime private. VITE_RESUME_MAX_MB is public. Serve the generated worker and PDF.js module chunks from the same origin with JavaScript MIME types. A hosted API cannot use the user's laptop model through loopback. No live hosted deployment has been verified.

## Release candidate

Use the [single-origin plan and checklist](RELEASE.md) as the primary option. Split hosting below is an alternative requiring end-to-end cookie and rewrite verification. TRUST_PROXY_HOPS defaults to zero. Only one verified production hop is supported.

## Interview release checks

Local development still uses the same environment and ports. The database user now needs index creation and normal read/write access to interviewsessions. No new service is required. See [engine](INTERVIEWS.md) for recovery behavior.

Before hosting, verify SPA deep links such as /interviews/:id and /history, same-origin API routing, HTTPS cookie set/clear, CSRF headers, JSON DELETE forwarding and independent proxy rate limits. Verify request timeouts with up to four sequential generation batches, provider retries, cold starts and disconnections. Client ceilings are 780 seconds for generation and 190 seconds for evaluation. Hosting limits may be shorter. Reopen history after an interrupted response. Never retry every POST blindly.

Confirm hosted AI availability, no-cost eligibility, hosted MongoDB persistence, index permissions, owner isolation, backups and recovery into a separate database. Verify hosted Actions separately. None of these release checks is established by local mock tests.

## Windows setup

Install Node 22.13+ on the 22.x line and run a local MongoDB Community service bound to loopback. Check the expected ports before starting another copy.

```powershell
Get-NetTCPConnection -State Listen | Where-Object LocalPort -In 3000,5173,27017
npm.cmd ci
node server/scripts/setup-env.js
npm.cmd run dev
```

Use npm ci on a fresh checkout with servers stopped. The setup script generates 32 random bytes as hex and writes server/.env with exclusive creation. It never prints the secret or replaces an existing file. For later starts use npm.cmd run dev alone. Use http://localhost:5173 exactly. A different hostname is a different origin. Stop your command with Ctrl+C.

| Setting | Meaning |
| --- | --- |
| NODE_ENV | Development and test listen on 127.0.0.1. Set production explicitly on a host to listen on 0.0.0.0. |
| PORT | Express port, default 3000. |
| MONGODB_URI | Required. Local default mongodb://127.0.0.1:27017/rehearsal. Include the database name. |
| JWT_SECRET | Required private random key, at least 32 characters. Use a separate generated key for each environment. Rotation invalidates outstanding tokens. |
| JWT_EXPIRES_IN | Default 2h. Positive integer with s, m, h or d, at most one day. No automatic renewal. |
| CLIENT_URL | Exact allowed origin without a trailing slash. Defaults to http://localhost:5173 locally. Legacy CLIENT_ORIGIN is a fallback. HTTPS required in production. |
| COOKIE_SECURE | Defaults to false in development and must be true in production. Host-only, HTTP-only, SameSite=Lax, Path=/, expiry matches token lifetime. Name rehearsal locally, __Host-rehearsal in production. |
| CSRF | No switch. Origin must equal CLIENT_URL and X-Rehearsal must equal 1 on JSON writes. The header is a request marker, not a secret. Credentialed CORS allows one origin. |
| client API_TARGET | Vite proxy destination, default http://127.0.0.1:3000. |
| client VITE_API_ORIGIN | Leave empty for same-origin cookies. All VITE_ variables are public. |

If server/.env already exists, edit missing keys locally. For a missing secret generate a fresh random value in a local password manager. Never share credentials or put them in Git. Restart after environment edits. Node loads server/.env in the server workspace. The server does not load client variables.

For startup failures check the database service, named database, credentials, network access, unique index permissions and port conflicts. Compare /api/v1/health and /api/v1/ready on ports 3000 and 5173. Check API_TARGET for proxy errors. A 403 on writes often means the actual origin differs from CLIENT_URL. For npm run preview -w client after a build, align CLIENT_URL with the preview origin before starting Express.

## AI environment

Keep AI_PROVIDER=mock for CI and any future hosted preview unless a separate provider review is completed. The existing server/.env works without edits. See [AI configuration](AI.md) for all eight server settings. Both real adapters connect to loopback on the backend host. A deployed backend cannot use a developer laptop's local daemon. No paid fallback is configured. Before running multiple instances, resolve the shared quota and short-lived question storage limitations.

## Testing and CI

The existing public GitHub Actions workflow runs npm run check with npm ci, Node 22, standard Ubuntu, no paid runners, a ten-minute bound and cancellation of superseded runs. Private repositories skip hosted checks to avoid usage overages under [Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Run checks locally in all cases.

Tests start a disposable mongod on loopback with a fresh data directory and generated key, ignoring the application URI. Windows automatically uses the standard MongoDB Server 8.2 binary when installed. Otherwise set MONGOMS_SYSTEM_BINARY to a trusted local mongod executable or allow mongodb-memory-server-core to download its platform binary on first run. CI depends on that download, requires no Atlas credentials and fails if the binary is unavailable.

## Outstanding deployment checks

Keep these open until verified in the target environment. Record the result and date in BUILD_STATUS.md. Local checks cannot certify the hosted setup.

- [ ] Verify production cookie forwarding through the HTTPS frontend rewrite, including sign-in, refresh, expiry, CSRF rejection and clearing on logout. See [security checks](SECURITY.md).
- [ ] Verify reverse-proxy client identity and independent rate limits across clients. Confirm the direct backend path cannot bypass the intended controls.
- [ ] Verify hosted MongoDB access, index creation and account persistence on the approved free tier.
- [ ] Complete a [backup and isolated recovery rehearsal](DATABASE.md) and document recovery results.
- [ ] Verify GitHub Actions after an authorized push or pull request targeting main. Check the actual Ubuntu logs for npm ci, MongoDB binary availability, lint, both suites and build. A skipped private-repository job is not a pass.

## Before any approved hosting

No deployment has been made. Check free eligibility, usage rights, location, storage, transfer, sleep policies and hard spending limits again. Do not enable billing or use a service that requires a payment method or paid fallback.

- For [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) confirm availability and the one-free-cluster-per-project limit. Use a dedicated database user with only required permissions, narrow network access and the Atlas-provided mongodb+srv URI. Encode credentials, insert /rehearsal before the query string and set only the backend MONGODB_URI privately. Do not use an unrestricted network rule.
- Proposed Vercel Hobby frontend builds from the root with npm run build and publishes client/dist. Keep VITE_API_ORIGIN empty. Configure an [external rewrite](https://vercel.com/docs/rewrites) from /api/:path* to the approved HTTPS Render origin with /api/:path* preserved before SPA fallback to /index.html. Never cache API responses. Static files alone cannot proxy.
- Proposed Render Free API uses npm ci and npm start from the root, the platform port, NODE_ENV=production, COOKIE_SECURE=true and CLIENT_URL equal to the exact public Vercel origin. Confirm Origin, Cookie and Set-Cookie survive the proxy, test deep links, refresh, CSRF rejection and sign-out with HTTPS before release. Do not rely on cross-site cookies between unrelated domains.
- The rate limiter is per process and Express does not trust forwarded IP headers by default. Proxied clients may share one limit. Verify the provider's actual proxy path and prevent untrusted forwarding before configuring trusted hops. Restarts reset counters. Verify host limits, cold-start timeouts and log redaction. No hosted compatibility is claimed.
