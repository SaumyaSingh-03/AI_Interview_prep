# Rehearsal product specification

Rehearsal helps a candidate practice for technical and HR interviews, learn from specific feedback and track progress over repeated attempts. It is a personal, zero-cost portfolio project. The foundation, accounts, preference editor and a protected AI preview are implemented. Full interviews and scoring history remain planned. BUILD_STATUS.md distinguishes verified behavior from future requirements.

## User journey and acceptance criteria

1. **Accounts.** Register with email and password, sign in, handle expiry and sign out. Hash passwords with bcrypt. Verify JWTs and derive ownership on the server. Never return password hashes. Users must be unable to inspect or modify someone else's data even with a valid resource ID.
2. **Onboarding.** Collect target role, experience, relevant skills, goals and preferred difficulty. Save editable preferences, explain how they affect practice and let users override defaults per session. Returning users can resume setup.
3. **Interview creation.** Choose technical or HR, topic, level and length. Show a summary before starting. Generate a bounded set of role-relevant questions through the server adapter. Validate the structure and reject empty or duplicate questions. Preserve the generated set and settings so profile edits cannot change an existing session.
4. **Simulation.** Present one prompt at a time with progress, a text answer and explicit submission. Validate nonempty, bounded input. Persist accepted answers before evaluation. Prevent duplicate submissions, support pausing and resuming at the correct question after a refresh and allow completion once required answers are recorded.
5. **Evaluation.** Assess technical accuracy, reasoning and clarity for technical answers. For HR, evaluate relevance, concrete examples, structure and reflection. Use a documented, versioned rubric with consistent score bounds. Return evidence from the answer, strengths, specific improvements and an example of a stronger response. Label AI and mock results, explain uncertainty and avoid hiring predictions.
6. **Feedback and recovery.** Offer a session summary with per-answer review, recurring gaps and recommended topics. Distinguish pending, failed and completed evaluation. A timeout, exhausted quota or malformed response must preserve work, explain what happened and allow safe retry without creating duplicate results. Never invent scores.
7. **History.** List the signed-in user's sessions with dates, type, topics, difficulty and status. Filter and reopen past questions, answers and feedback. Resume incomplete interviews without regenerating questions.
8. **Topic practice.** Select a skill for focused question practice with the same answer, evaluation and retry rules. Distinguish individual practice from full interviews in history and totals.
9. **Progress.** Show completed sessions, practice volume, trends over time and topic strengths and gaps with accessible Recharts visualizations and text equivalents. Count each result once, exclude pending, failed and mock scores from real averages and show sample sizes. Separate incompatible rubrics. Provide useful empty states.

## Quality and constraints

- Use JavaScript, React/Vite, Tailwind, Lucide, Express and npm workspaces. Add Framer Motion when meaningful transitions are needed. Introduce MongoDB/Mongoose, bcrypt, JWT and charts with their owning features.
- Use warm ivory, charcoal, burnt orange and muted sage. Keep serif headlines, sans-serif copy, generous whitespace and editorial hierarchy. Avoid repetitive card grids, gradients, glass and ornamental clutter. Support narrow screens, keyboard navigation, clear focus, reduced motion and accessible labels, contrast and live errors.
- Keep one modular backend and feature-based UI. Version public APIs under /api/v1. Preserve existing data and contracts. Document migrations and rollback. Bound external requests and paginate growing lists. Show explicit loading, success, empty and failure states.
- Validate inputs server-side, rate-limit costly and authentication paths, restrict origins and protect credentials. Minimize personal data and explain third-party processing before sending answers. Treat AI content as untrusted data. Never log secrets or raw answers. Test isolation, recovery and critical journeys.
- Only eligible free services with no billing or automatic upgrades. Target GitHub, Vercel Hobby, Render Free, Atlas M0 and a verified free LLM tier. Use an explicitly labeled deterministic mock for local work and tests once AI is introduced. No paid fallback. The core development loop must work without accounts.
- Maintain tests, documentation, changelog and reproducible builds. See AGENTS.md for change controls and ROADMAP.md for deferred extensions.
