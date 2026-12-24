# Rehearsal

Rehearsal is a full-stack interview practice application for students preparing for technical and HR rounds. A list of sample questions makes it hard to revisit an answer, practice under time pressure or see what to work on next. Rehearsal keeps a private record of the attempt, feedback and next steps.

**v1.0.0 candidate · Local demo** — The default provider uses deterministic questions and scripted feedback. The activity is real. The scores are simulated. Genuine inference and public hosting remain unverified.

## What you can do

- Choose technical, HR, behavioral or mixed interviews. Set difficulty, topics, 5/10/15 questions and an optional deadline.
- Practice with immediate feedback or hide feedback until the end. Save a draft, pause, resume and review past work.
- Review selected resume evidence and try contextual follow-ups without increasing the planned question count.
- Drill one topic or track activity through charts, weekly goals, streaks and badges. Manage a private photo and light, dark or system appearance.

## Screenshots

Synthetic account, scripted provider. [Dashboard](docs/screenshots/dashboard.png) · [Analytics](docs/screenshots/analytics.png) · [Mobile achievements](docs/screenshots/achievements.png)

![Rehearsal dashboard with saved interview activity](docs/screenshots/dashboard.png)

## Run locally

Use Node.js 22.13 or later in the 22 series, or Node 24+, npm and a running MongoDB Community service. First-time Windows setup from the repository root uses

```powershell
npm.cmd ci
node server/scripts/setup-env.js
npm.cmd run dev
```

Skip setup-env when server/.env already exists. Open http://localhost:5173. The API listens on loopback port 3000. Check /api/v1/health for liveness and /api/v1/ready for database readiness. Stop the development command with Ctrl+C. Check occupied ports before starting a second copy.

Use [server/.env.example](server/.env.example) for the named MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL, PORT, cookie and AI settings. Keep secrets in the ignored server environment. [Client configuration](client/.env.example) is public. Leave VITE_API_ORIGIN empty for same-origin requests. No model, external account or paid API is required for the demo.

## Architecture

```mermaid
flowchart LR
  UI[React · Vite · Tailwind] -->|Cookie and JSON| API[Express]
  UI --> Worker[Browser PDF and DOCX worker]
  Worker --> Review[Editable review]
  Review -->|Approved excerpts| API
  API --> Auth[JWT and bcryptjs]
  API --> Engine[Interview service]
  Engine --> DB[(MongoDB via Mongoose)]
  Engine --> AI[Zod contracts and prompts]
  AI --> Mock[Scripted provider]
  AI --> Local[Optional loopback model]
```

A JavaScript modular monolith keeps HTTP handling, persistence and model adapters separate. Authentication uses bcryptjs and signed, expiring JWTs in HTTP-only cookies. The server checks the user's session version and resource ownership. Password changes and logout revoke all sessions. Writes require the trusted Origin, JSON and X-Rehearsal header.

```mermaid
stateDiagram-v2
  [*] --> Generating
  Generating --> Failed
  Failed --> Generating: Explicit retry
  Generating --> Ready
  Ready --> Active
  Active --> Paused
  Paused --> Active
  Active --> Completed
  Paused --> Completed: Deadline
```

One creation ID identifies a plan. The server saves an answer before requesting evaluation. A failed evaluation can be retried without awarding XP twice. Deadlines continue during pauses. [Engine rules](docs/INTERVIEWS.md) explain locking, retry and scoring.

Original files stay in the browser. PDF.js and ZIP/XML readers extract text with limits. Paste text when extraction fails. Review private details before saving a reusable profile or approving a question plan. Profile deletion leaves interview history intact. [Resume privacy and local model setup](docs/RESUME.md) covers retention and limitations.

The [AI service](docs/AI.md) validates input and structured output, limits usage and keeps expected points private. A failed local model never switches silently to fixtures. The local llama.cpp and Ollama options require separately configured models. Feedback is a coaching aid.

## Verification and hosting

Run `npm.cmd run check` for ESLint, Vitest, Node tests and the production build. Tests use disposable MongoDB and test providers. A compatible mongod binary must be installed or available for the test runner to download. See [actual results](BUILD_STATUS.md).

For a single-origin rehearsal, build with `npm.cmd run build`, set SERVE_CLIENT=true in the server environment and run `npm.cmd start` with CLIENT_URL matching the served origin. Return to the development settings before using Vite. Production requires HTTPS, a verified proxy topology and a hosted database. Follow the [release checklist](docs/RELEASE.md) before publishing.

[Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Database](docs/DATABASE.md) · [Security](docs/SECURITY.md) · [Interview guide](docs/INTERVIEW_GUIDE.md) · [Future roadmap](ROADMAP.md)
