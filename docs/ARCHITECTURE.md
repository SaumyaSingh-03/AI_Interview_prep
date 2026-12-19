# Architecture

## Phase 1 runtime

```mermaid
flowchart LR
  A[React App] --> B[Health feature]
  B --> C[Shared JSON client]
  C --> D[Vite proxy]
  D --> E[Express app]
  E --> F[Health router]
```

One npm workspace root owns the lockfile, lint and orchestration. The two packages can run independently. The browser loads the UI from Vite. With default settings it requests /api/v1/health on the same origin. Vite forwards that request to Express. A configured public API origin bypasses the proxy. No database or external API participates.

- client/src/App.jsx composes the preview. features/health owns connection state and retry. shared/api.js owns the API prefix, HTTP failure handling and timeout. styles.css defines Tailwind 4 tokens through @theme. The Vite plugin compiles CSS. Fonts ship locally.
- server/src/index.js validates the port and opens the listener. app.js assembles middleware and routes without opening a port on import. Tests can start the same app on an isolated port.
- modules/health is a domain router with no business or persistence layer because liveness requires neither. Keep one backend process with internal module boundaries.

## Extension rules (planned)

Add a feature directory when a real workflow needs it. Keep feature-specific views and state together. Promote repeated controls to shared UI, route API calls through the shared client and centralize session handling and error mapping there. Lazy-load heavy routes such as analytics.

Within a server domain use routes and validators for input, controllers for HTTP translation, services for decisions and model or repository functions for database queries. Only call another domain through its exported service. Keep dependency flow one-way. Inject external adapters at application assembly so tests can substitute fakes.

The future AI boundary exposes generateQuestions(settings) and evaluateAnswer(input) returning validated domain data. Inputs contain the minimum relevant context. Keep prompts, output schemas and rubric versions separate. Select an adapter and model via server environment settings. Adapters translate provider-specific requests, quotas, timeouts and errors. Start with a labeled deterministic mock. Add live adapters only after cost and privacy review. Never silently switch providers or mix mock results with real analytics.
