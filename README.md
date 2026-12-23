# Rehearsal

See [resume preparation and local AI setup](docs/RESUME.md) for reviewed PDF, DOCX and pasted input, optional adaptive follow-ups and Windows llama.cpp instructions. Simulation remains the default. No model is bundled.

Rehearsal is a personal interview preparation platform. Create an account, set your preferences and practice a full interview or a single topic. Saved work, reports and progress are private to your account. The default mock provider uses scripted examples and cannot measure interview readiness.

## Run from the repository root

Use Node 22.13+ on the 22.x line, npm 10 and a running local MongoDB service. The setup command creates an ignored server/.env only if missing and generates a private signing secret. No AI credentials are required. For a fresh checkout in Windows PowerShell run

```powershell
npm.cmd ci
node server/scripts/setup-env.js
npm.cmd run dev
```

For subsequent starts use npm.cmd run dev from the root. If ports 5173 and 3000 are already serving this app, reuse them. Stop your own development command with Ctrl+C.

Open http://localhost:5173 using the exact hostname. Open http://localhost:5173/api/v1/health to check API liveness. Check http://localhost:5173/api/v1/ready for MongoDB. Create an account with a 12+ character password, edit your name and preferences, reload and sign out everywhere. Open /profile while signed out to verify the redirect. Sign in again and change the password. The old password should fail.

Run npm.cmd run check before handing off changes. Tests generate temporary keys and launch an isolated MongoDB process with a separate data directory. See [setup and troubleshooting](docs/DEPLOYMENT.md) for binary requirements and hosting limits.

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

## Try a saved interview

1. Register and complete the four onboarding steps. Existing users can edit **Profile → Review interview preferences**.
2. From **New interview**, select Technical, Guided practice, five questions and Untimed. Review setup, generate questions and begin. Submit an answer, read feedback and select **Next question**. Try confirming a skip.
3. Type a draft, wait for **Draft saved**, then **Save and exit**. Reload, choose **Continue** and **Resume interview**. Finish the remaining positions, review completion and confirm. Expand individual questions in the report.
4. Open **History**, search or filter by status, reopen the report or use **Try again**. Choose Mock interview to delay feedback until completion. Timers keep running while away. Only use Delete on disposable work you intend to permanently remove.
5. Try **Practice** with SQL, submit one answer and open **Practice history**. Check **Analytics** for separate averages, UTC activity and topic counts. Sign out and back in to reopen saved records.

Use non-sensitive sample answers. The application saves drafts, submissions and feedback in MongoDB. See [session rules](docs/INTERVIEWS.md) and [current limitations](BUILD_STATUS.md).

## Appearance and milestones

Choose a theme in navigation or on your profile. Use Profile to crop a photo or set a weekly answer goal. Achievements shows badges and XP calculated from saved practice. See [experience and verification](docs/EXPERIENCE.md).

## Try the separate AI preview in development

Sign in and save all five interview preferences. Visit /ai directly in development, choose a category and difficulty, and select **Generate question**. Enter a non-sensitive answer and select **Evaluate answer**. Try HR to see technical accuracy marked as not applicable. The default **Mock mode** uses scripted fixtures without calling a model. No AI setup or API key is needed. Questions expire after 15 minutes and answers are not saved.

See [AI architecture and settings](docs/AI.md) for limits, optional local Ollama and llama.cpp support and test boundaries.

## How it fits together

The client handles what you see. Express handles HTTP requests. In development Vite forwards /api requests to Express, so the UI can use one relative path. The shared lockfile records dependency versions for both apps. The backend stays one app as new features are added.

Read [current status](BUILD_STATUS.md), [product requirements](PROJECT_SPEC.md), [roadmap](ROADMAP.md), [engineering rules](AGENTS.md) and [changes](CHANGELOG.md). Technical references cover [architecture](docs/ARCHITECTURE.md), [HTTP](docs/API.md), [security](docs/SECURITY.md), [data](docs/DATABASE.md) and [environment and hosting](docs/DEPLOYMENT.md).
