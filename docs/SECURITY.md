# Security boundaries

## Resume and model boundary

Only explicitly reviewed excerpts can cross the document boundary. The worker never renders HTML, macros or PDF scripts. Its size, XML and time limits reduce risk but cannot guarantee isolation against parser defects. Keep dependencies current. Check [privacy, deletion and retention](RESUME.md) before changing storage. Protect personal data in backups. Treat model suggestions, quoted answer fragments and generated text as untrusted plain text. Resume questions must reuse a term from reviewed evidence. This lexical check cannot rule out factual errors or invented experience. Only server-configured, private local inference is supported.

## Private profile photos

The browser sends only cropped RGB bytes. The authenticated write path validates a single fixed raster shape, encodes a new PNG and updates by owner and session version. No original upload, external host, filesystem or user filename enters storage. Restrict database and backup access, and keep the avatar endpoint out of shared caches. Only the visual theme is saved in localStorage.

## Interview records

All interview, practice and analytics operations require a verified account. Session access always includes owner, and write operations including DELETE require Origin, the custom header and strict JSON. No user-supplied scores, identity, provider or deadlines. Responses use an allowlist. History and analytics exclude answer text. Mock mode withholds review until completion. AI output and answers render as text.

The application saves interview drafts, answers, reference material and feedback in MongoDB without application-level field encryption. Limit database and backup access. Avoid sensitive text, including in search terms and topic URLs that may enter browser history. A confirmed deletion removes only the selected session and its embedded data. No automatic purge or backup erasure. Establish a retention policy and review proxy logging before hosting.


## Session lifetime and sign-out

Registration and login set a host-only, HTTP-only SameSite=Lax cookie. The JWT and cookie use the same fixed lifetime, two hours by default and at most one day via JWT_EXPIRES_IN. There is no sliding expiration or automatic renewal. The client checks /api/v1/auth/me on reload. Expired or revoked sessions require a new login. A tab can display previously loaded information until a protected request or refresh.

The API checks the JWT signature, issuer, audience, expiration and the user's stored sessionVersion. Logout increments the version and clears the requesting browser's cookie. Changing the password updates the bcrypt hash and increments the version atomically. Both operations invalidate all previous sessions for that account, including sessions on other devices. Single-device revocation is not supported.

## AI preview

Only authenticated accounts may generate or evaluate. Ownership is derived from the verified identity. Evaluation accepts an answer and a server-generated ID, never a supplied rubric. The server omits account IDs, email and name from prompts. Free text can still contain personal information. Avoid sensitive material. No application logging of model content or token credentials is allowed. The [AI design](AI.md) documents limits, untrusted output handling and remaining risks.

## Development and production

- Development HTTP uses loopback only. Production requires an HTTPS client origin and a Secure cookie with the __Host- prefix. Keep VITE_API_ORIGIN empty with the same-origin proxy. Never expose secrets through frontend settings or logs.
- Account writes require an exact Origin match, X-Rehearsal header and JSON. Verify production forwarding of Origin, Cookie and Set-Cookie including removal on logout. Check no-store responses and reject requests from unapproved origins.
- Registration, login and password changes share 15 attempts per IP per 15 minutes, including successes. Counters are process-local and reset on restart. Express ignores forwarded addresses by default. Production can explicitly trust one verified hop with TRUST_PROXY_HOPS=1. A reverse proxy can make unrelated clients share a limit. Verify the actual proxy path and trusted hops before changing that policy. Never trust arbitrary client-supplied forwarding headers.
- Keep real environment files, keys, database files, backups, logs and test reports outside Git. Check tracked and untracked paths before publishing. Use temporary isolated databases for automated checks.

Production proxy, hosted database, recovery and CI verification remain open in the [deployment checklist](DEPLOYMENT.md).
