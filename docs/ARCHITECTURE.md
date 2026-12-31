# Architecture

## Release runtime

Optional SERVE_CLIENT=true mounts client/dist in Express with an extensionless SPA fallback outside /api and /assets. Keep Vite for development. See [proxy and deployment gates](RELEASE.md). History is paginated ten rows at a time. Analytics projects selected fields but still scans the owner’s records. Measure this at scale before adding rollups.

## Phase 5 runtime

See [appearance, photos and rewards](EXPERIENCE.md). The application shell selects public, sidebar or focused layouts. The development preview is excluded from production routing. Analytics derives achievements using the existing owner projection. Account photo reads use a protected revision URL. The photo write route checks authentication before its dedicated body parser.

```mermaid
flowchart LR
  A[React App] --> B[Health feature]
  B --> C[Shared JSON client]
  C --> D[Vite proxy]
  D --> E[Express app]
  E --> F[Health and readiness]
  A --> G[Account routes and useSession]
  G --> C
  E --> H[Origin checks and JSON parser]
  H --> I[Auth and users routers]
  I --> J[Controllers and validators]
  J --> K[Auth service]
  J --> L[User service]
  K --> L
  L --> M[Mongoose and MongoDB]
  A --> N[Development AI preview]
  N --> C
  H --> O[Authenticated AI routes]
  O --> P[AI service]
  P --> Q[Mock or local inference]
  A --> R[Lazy practice routes]
  R --> C
  H --> S[Protected interview router]
  S --> T[Generation and answer services]
  T --> P
  T --> U[Session state and versioned writes]
  U --> M
  H --> V[Protected analytics]
  V --> W[Owner projections and recovery]
  W --> U
```

One npm workspace root owns the lockfile, lint and orchestration. The two packages can run independently. The browser loads the UI from Vite. With default settings it requests /api/v1/auth/me on the same origin. Vite forwards that request to Express. A configured public API origin bypasses the proxy. Account routes use MongoDB. Liveness stays independent of database readiness.

- client/src/App.jsx composes public, focused and signed-in screens. The session hook owns account connection state and retry. The reusable health indicator is no longer mounted on the public site. shared/api.js owns the API prefix, HTTP failure handling and timeout. styles.css defines Tailwind 4 tokens through @theme. The Vite plugin compiles CSS. Fonts ship locally.
- server/src/index.js validates the port and opens the listener. app.js assembles middleware and routes without opening a port on import. Tests can start the same app on an isolated port.
- modules/health is a domain router with no business or persistence layer because liveness requires neither. Keep one backend process with internal module boundaries.

## Practice and interview boundaries

React loads the authenticated practice routes together and remounts them per account. They share the credentials-aware API client. Reads are cancellable and keyed to the current resource. Changing filters, returning to a page or reloading retrieves fresh data. No shared cache of private work. One analytics request supplies dashboard totals, trend, recommendations and recent interviews. Native progress elements, an SVG and text values avoid a chart dependency.

Express creates one AI service for the preview and persistent flows. modules/interviews owns contracts, generation, answer processing, state transitions, storage and public views. modules/analytics consumes owner-filtered projections and calculates statistics and recommendations without writing totals to another collection. See [engine decisions and diagrams](INTERVIEWS.md).

## Listener and storage boundaries

Development and test mode bind Express to IPv4 loopback (127.0.0.1), matching the Vite proxy. Only explicit production mode binds to 0.0.0.0 on the configured port for the hosting platform. Binding limits network exposure independently of CORS. See [security](SECURITY.md) for session and proxy assumptions.

Development uses a persistent MongoDB service. Automated account tests use a disposable process and separate data directory. Readiness, a browser refresh and an isolated login each check different behavior. Only a sign-in against the same persistent database after a full backend restart verifies the outstanding restart scenario.

## Account boundaries

On mount, useSession checks GET /auth/me before resolving protected routes. Only this check backs off on transport errors, 408, 500 (including Vite proxy errors), 502, 503 and 504. Waits are 1, 2, 4 and then 5 seconds, up to ten total attempts or 40 seconds per cycle. A 401 ends the check as signed out. Other failures stop automatic attempts. Manual Retry starts another bounded cycle. Unmount and timeout cancel pending work. The shared API client reports HTTP status and never replays writes.

React Router protects /profile and /password. The shell owns one useSession instance. Its initial /auth/me request resolves before protected content appears. The browser handles cookie transport. The request helper includes credentials, adds the write header and maps server errors to safe copy. Session invalidation clears account state on the next protected request. The default session lifetime is two hours from issue. Activity does not extend it. There is no polling, refresh token or persistent JavaScript storage of authentication data. Only the visual theme is saved in localStorage.

The startup module validates configuration, connects once, ensures indexes and starts Express. SIGINT and SIGTERM stop accepting requests and close Mongoose. The app factory supports separate HTTP listeners in tests. Helmet, credentialed CORS, no-store responses and write checks wrap the account routes. A process-local IP limiter covers registration, login and password changes. Controllers validate exact schemas before calling services.

The auth service uses bcryptjs at cost 12 with a 72-byte input cap. Unknown email still triggers a hash comparison. HS256 JWTs contain the user ID, session version, issuer, audience and expiry. requireSession verifies the signature and claims, then retrieves the matching user by ID and version. Public serialization lists fields explicitly. The users service owns database operations. Updates check the same identity atomically.

Logout increments the version for every session on that account and clears the cookie. Password changes check the old password and atomically update the hash and version before clearing the cookie. This requires a database read per protected request and deliberately provides global sign-out. Already rendered data in another open tab may remain visible until its next request or refresh.

## Phase 5.5A

New interview embeds the [resume editor](RESUME.md). A browser worker lazily loads document readers. Only allowlisted structured excerpts enter the existing user and interview endpoints. Generation and follow-ups share the versioned AI service. The session stores each eligible replacement atomically with the original answer's result. See [engine recovery](INTERVIEWS.md).

## Extension rules

Add a feature directory when a real workflow needs it. Keep feature-specific views and state together. Promote repeated controls to shared UI, route API calls through the shared client and centralize session handling and error mapping there. Lazy-load heavy routes such as analytics.

Within a server domain use routes and validators for input, controllers for HTTP translation, services for decisions and model or repository functions for database queries. Only call another domain through its exported service. Keep dependency flow one-way. Inject external adapters at application assembly so tests can substitute fakes.

The [AI module](AI.md) exposes generateQuestions(settings) and evaluateAnswer(input) returning validated domain data. Inputs contain the minimum relevant context. Keep prompts, output schemas and rubric versions separate. Select an adapter and model via server environment settings. Adapters translate provider-specific requests, quotas, timeouts and errors. The labeled deterministic mock is the default. Local Ollama and llama.cpp are optional. Review cost and privacy before enabling additional providers. Never silently switch providers or mix mock results with real analytics.
