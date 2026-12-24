# v1.0.0 release checklist

This is a candidate. Local verification cannot certify public hosting.

## Local gates

- [x] Check branch, lockfile dry run, npm dependency tree and audit.
- [x] Run npm.cmd run check with mock providers and disposable MongoDB.
- [x] Check production asset sizes, resume dependencies and API privacy boundaries.
- [ ] Rehearse a clean checkout on the target OS. Verify hosted GitHub Actions including MongoDB binary availability. The public-repository gate skips private repositories.
- [ ] Review the Git diff, public screenshots, documentation and license rights before authorizing release.

## Conditional hosting plan

Keep one HTTPS origin for the SPA and API. From the workspace root install with npm ci including dev dependencies and run npm run build. Publish client/dist through Express with SERVE_CLIENT=true and npm start. Do not ship local .env files. Set NODE_ENV=production, CLIENT_URL to the exact HTTPS origin, COOKIE_SECURE=true, a fresh JWT_SECRET, JWT_EXPIRES_IN=2h, MONGODB_URI with a named database, AI_PROVIDER=mock and the platform PORT. Leave VITE_API_ORIGIN empty. Missing assets and API routes should retain 404 responses. Restart after rebuilding. The default development setup remains separate Vite and Express.

- [ ] Confirm eligibility, regional availability, acceptable data processing, quotas and no payment method, automatic charges or upgrades. Stop if unavailable. No account eligibility has been established.
- [ ] A single Node service avoids a cross-site cookie dependency. [Render Free](https://render.com/docs/free) is a possible demo host under [its terms](https://render.com/terms). Check cold starts, ephemeral disk, bandwidth and the shared 750-hour monthly allowance. It is unsuitable for uptime guarantees.
- [ ] [Atlas Free limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) apply to regions, capacity and backup features. Verify [terms](https://www.mongodb.com/legal/cloud-terms-of-service), TLS, least-privilege account, network allowlist, index permissions and photo storage growth. Avoid unrestricted network access.
- [ ] If using separate static hosting, [Vercel terms](https://vercel.com/legal/terms) require age 16 or above and restrict Hobby to personal or noncommercial use. Build from root to client/dist. Route /api/* to a verified HTTPS API before the SPA fallback. Preserve asset URLs, Origin, headers, cookie set and clear and DELETE bodies. Do not point cookie auth across unrelated domains.
- [ ] Leave TRUST_PROXY_HOPS=0 unless the platform guarantees exactly one unavoidable trusted proxy that overwrites the client address. Only then consider 1. Verify independent client limits and spoof resistance. Do not enable this behind unequal paths. See [Express proxy guidance](https://expressjs.com/en/guide/behind-proxies.html). In-memory quotas reset on restart and do not coordinate between instances.
- [ ] Verify /api/v1/health and /api/v1/ready, HTTPS redirects, CSP, login, refresh, expiry, logout, CSRF, deep links, PDF modules, themes and narrow screens. Verify shutdown drains traffic within the host deadline. Test physical devices and assistive technology.
- [ ] Verify privacy disclosure, consent, deletion and retention. Restrict access to logs and backups. Take an encrypted backup before changes. Restore to a separate restricted database, verify counts, ownership, unique indexes and sample session results, then rehearse rollback. Never overwrite the original. See [database](DATABASE.md).
- [ ] Before claiming genuine inference, follow [the synthetic quality matrix](RESUME.md). The local adapter requires a model on the API host. Never expose the developer's device. A mock-only demonstration must retain the simulation labels.
- [ ] Obtain explicit approval for any publication, deployment, merge or version tag.
