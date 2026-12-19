# Rehearsal

A personal interview preparation platform in development. Phase 1 provides an editorial preview and a working API connection indicator. No account, MongoDB instance or AI key is needed.

## Run from the repository root

Use Node 22.13+ on the 22.x line and npm 10. In Windows PowerShell run

```powershell
npm.cmd ci
npm.cmd run dev
```

After installation you only need the second command. Open http://localhost:5173 and look for **API connected**. Use the circular arrow to retry. Stop the development command with Ctrl+C.

| Root command | Purpose |
| --- | --- |
| npm run dev | Run Vite and Express together with file watching |
| npm run dev -w client | Start the frontend alone |
| npm run dev -w server | Start the API alone |
| npm start | Start Express without watching |
| npm run lint | Check JavaScript and JSX |
| npm test | Run client and server tests |
| npm run build | Create client/dist |
| npm run check | Run lint, tests and production build in order |

Use npm.cmd in place of npm if PowerShell blocks npm.ps1.

## How it fits together

The client handles what you see. Express handles HTTP requests. In development Vite forwards /api requests to Express, so the UI can use one relative path. The shared lockfile records dependency versions for both apps. The backend stays one app as new features are added.

Read [current status](BUILD_STATUS.md), [product requirements](PROJECT_SPEC.md), [roadmap](ROADMAP.md), [engineering rules](AGENTS.md) and [changes](CHANGELOG.md). Technical references cover [architecture](docs/ARCHITECTURE.md), [HTTP](docs/API.md), [data](docs/DATABASE.md) and [environment and hosting](docs/DEPLOYMENT.md).
