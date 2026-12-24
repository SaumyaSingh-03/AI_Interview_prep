# HTTP API v1

## GET /api/v1/health

Public liveness check. No authentication, body, query parameters or required headers. A successful request returns HTTP 200, application/json and Cache-Control: no-store.

```json
{ "status": "ok", "service": "rehearsal-api" }
```

Both fields are required strings with the literal values above. The public footer no longer polls this endpoint. The session check surfaces connection failures and offers a retry. Success confirms Express reachability only.

## GET /api/v1/ready

Public. Returns 200 with {"status":"ready"} when Mongoose is connected, otherwise 503 UNAVAILABLE. Initial connection failure prevents startup.

## Account routes under /api/v1

Writes require Content-Type application/json, the exact configured Origin and X-Rehearsal set to 1. Send a JSON object up to 16 KiB with only the listed keys. Send {} for logout. Protected requests need the HTTP-only session cookie.

| Method and path | Access and body | Success |
| --- | --- | --- |
| POST /auth/register | Public. fullName, email, password | 201 user and cookie |
| POST /auth/login | Public. email, password | 200 user and cookie |
| GET /auth/me | Protected | 200 user |
| POST /auth/logout | Protected. {} | 204, revoke all sessions and clear cookie |
| PATCH /auth/password | Protected. currentPassword, newPassword | 204, revoke all sessions and clear cookie |
| GET /users/profile | Protected | 200 user |
| PATCH /users/profile | Protected. One or more of fullName and preference fields | 200 updated user |
| POST /users/onboarding | Protected. Five required preference fields and optional preferredTopics | 200 updated user, onboardingComplete true |

User responses have one top-level user object with string id, fullName, email, targetRole, experienceLevel, interviewType, preparationGoals, createdAt and updatedAt (ISO dates), string arrays technicalSkills and preferredTopics and boolean onboardingComplete. No passwords, hashes, session versions or JWTs in JSON.

Names accept 2–80 characters including letters, spaces, periods, hyphens and apostrophes. Email is trimmed and lowercased, maximum 254 characters. New passwords require 12 characters after trimming for length and at most 72 UTF-8 bytes. Passwords are hashed exactly as entered. Current and new values must differ.

Preferences are nonempty trimmed values. targetRole is up to 100 characters, experienceLevel is student, entry, mid or senior, technicalSkills contains 1–20 distinct strings of 1–50 characters, interviewType is technical, hr or both and preparationGoals is up to 500 characters. Optional preferredTopics accepts zero to five distinct trimmed strings of 1–50 characters. Omitting it preserves existing preferences.

Errors use the envelope below. Codes include 400 INVALID_INPUT, 401 INVALID_LOGIN or SESSION_INVALID, 403 CSRF or WRONG_PASSWORD, 409 EMAIL_TAKEN, 413 TOO_LARGE, 415 JSON_REQUIRED, 429 RATE_LIMIT, 500 INTERNAL and 503 UNAVAILABLE. Registration, login and password change share 15 attempts per IP every 15 minutes including successes.

## Profile additions under /api/v1/users

User responses include weeklyGoal (default 10) and avatarRevision (nullable UUID). PATCH /profile accepts weeklyGoal as an integer from 1 through 100. Reward fields are read-only and rejected on writes. Avatar routes require the session cookie, accept no query keys and use the existing write checks. POST and DELETE share 10 writes per account per minute.

| Method and path | Body | Response |
| --- | --- | --- |
| POST /avatar | Strict JSON with rgb, exactly 102400 standard base64 characters representing 160 × 160 RGB8, no padding. Only this route permits 101 KiB | 200 { user } with fresh revision |
| GET /avatar/:revision | None | 200 image/png with no-store, or 404 for stale, missing or foreign revisions |
| DELETE /avatar | {} | 200 { user } with null avatarRevision |

Invalid input returns 400, oversized bodies 413, sign-in failures 401, CSRF failures 403 and throttling 429.

## Resume profiles and model suggestions

Authenticated GET /api/v1/users/resume returns { resume } with the current owner's private profile or null. POST replaces it with a strict JSON object and returns { resume }. DELETE accepts {} and returns { resume: null }. These actions share 30 requests per minute per owner. No query parameters. All account and CSRF rules apply.

Required fields are summary (450 characters), experience (600), education (300), certifications (250), skills (up to 12 strings of 1–50 characters), projects (up to four strings of 2–500 characters). Empty sections are allowed but at least one must contain data. Likely sensitive text and common injected commands are rejected. Only structured fields are accepted. See [privacy and deletion](RESUME.md).

Authenticated POST /api/v1/ai/skills accepts the same object for optional local skill suggestions and returns { mode, skills }. Mock mode rejects it with AI_CONFIG. GET /api/v1/ai/mode adds an optional boolean available for llama.cpp. Both share the AI rate limit.

## AI preview under /api/v1/ai

All AI routes require a current session. The write rules above also apply here. Every success returns 200 and includes mode (mock, ollama or llamacpp). All AI routes share 12 requests per account per minute.

| Route | Request | Response fields in addition to mode |
| --- | --- | --- |
| GET /mode | None | None |
| POST /questions | category (technical, hr, behavioral or situational), difficulty (beginner, intermediate or advanced), optional integer count 1–5 default 1 | questions array of { id, text, category, difficulty, topic } |
| POST /evaluate | questionId (UUID from generation), answer (trimmed 1–3000 characters) | feedback and rubricVersion (coaching-v1) |

Generation uses completed profile preferences. Reference points and evaluation criteria stay on the server. Question IDs expire after 15 minutes, on eviction or on process restart. Foreign and unknown IDs return the same error. No interview records are created.

Feedback contains overall, technicalAccuracy, relevance, clarity and completeness (integers 0–100 with technicalAccuracy null outside technical questions), strengths, improvements and suggestedStructure (arrays of strings), plus improvedAnswer (string). Overall is calculated by the server. Mock scores are illustrative.

Errors use the standard envelope. Additional responses include 404 AI_EXPIRED, 422 PROFILE_REQUIRED or AI_BLOCKED, 429 AI_BUSY or AI_DAILY_LIMIT, 502 AI_INVALID_OUTPUT, 503 AI_CONFIG or AI_UNAVAILABLE and 504 AI_TIMEOUT. See [AI limits and versions](AI.md).

## Interviews and practice under /api/v1/interviews

POST / accepts additional optional adaptive (boolean) and resume (approved profile object as above). Practice does not accept them. Session summaries include resumeBased and adaptive. Active details include preparing, followUp and keptPlan. While preparing, current is null and the next slot is locked. Reload GET /:id to check progress. A new draft, submission or skip for a locked slot returns 409. The approved input, digest and job IDs are never returned.

Require the session cookie and the same write protections as accounts, including a JSON body on DELETE. No query parameters except on the list. IDs in paths are lowercase 24-digit hex ObjectIds. requestId and questionId are UUIDs. All successes return 200. The per-account limit is 180 requests per minute with a shared sublimit of 40 for creation, regeneration, submission, skipping and retry.

| Method and relative path | Input | Success body |
| --- | --- | --- |
| POST / | requestId, targetRole, category, topics, mode, difficulty, count, minutes | { session } |
| POST /practice | requestId, topic, difficulty | { session } |
| GET / | Optional kind, page, search, status, category, sort | { items, total, page, pages } |
| GET /:id | None | { session } including current position |
| POST /:id/start, /:id/pause, /:id/resume, /:id/complete | {} | { session } |
| POST /:id/regenerate | {} for failed generation only | { session } |
| PATCH /:id/draft | questionId, answer (0–3000 characters) | { saved: true } |
| POST /:id/submit | questionId, answer (trimmed 1–3000 characters) | { session } |
| POST /:id/skip, /:id/retry | questionId (current or failed respectively) | { session } |
| GET /:id/results | Completed only | { session } |
| DELETE /:id | {} | { deleted: true } |

Create requires completed onboarding. targetRole is 1–100 characters. category is technical, hr, behavioral or mixed. topics contains 1–5 distinct strings of 1–50 characters. Practice takes one topic under the same length limit. mode is guided or mock. difficulty is beginner, intermediate or advanced. count is 5, 10 or 15. minutes is 0, 10, 20, 30 or 45. Both are JSON numbers. Use a fresh requestId per new session and reuse it on network retry.

List defaults to interview, page 1 (1–10000), ten per page, most recently updated first. Set kind=practice for individual practice. search is a literal title or topic substring up to 80 characters. Filter by status or category. sort accepts recent, oldest or score (descending). Empty pages have no items.

- Summaries include id, kind, title, targetRole, status, category, mode, topics, difficulty, count, minutes, provider, position (answered plus skipped), answered, skipped, unresolved, overall (number or null), createdAt and updatedAt. startedAt, deadline, completedAt and expired appear when applicable. Dates are ISO strings.
- Session detail adds serverTime, optional generation failure code and, when active, draft and current (safe question or null). A safe question contains id, text, topic, category and difficulty. Guided review includes recorded positions. Mock interviews omit review until completion. Completed sessions add breakdown entries { topic, count, score } and review of all positions.
- Review rows contain question, status (unanswered, skipped, processing, failed or evaluated) and applicable text, submittedAt, safe failure code and feedback using the preview shape. Private answer keys, job IDs and user IDs are excluded.
- Generation or evaluation failure can return a saved session with status failed or an unresolved review row. Inspect state before retrying. 400 rejects malformed input, 401 invalid sessions, 403 invalid write origin/header, 404 missing or foreign records, 409 SESSION_CONFLICT invalid transitions or stale submissions, 409 PROVIDER_CHANGED incompatible AI settings, 422 PROFILE_REQUIRED incomplete onboarding and 429 BUSY account throttling. Other standard errors still apply.

## GET /api/v1/analytics

Authenticated, no parameters, 60 requests per minute per account. Returns 200 with completed, started, practice, attempted, skipped, completionRate (nullable percent), current, longest, activeDays, weeklyDays, week [{ day, count }], items (up to four recent interview summaries), optional unfinished summary, recommendations [{ topic, difficulty, reason }] and groups. Each group includes provider, rubricVersion, averageInterview, interviewCount, averagePractice, practiceCount, topics, strongest, weak and trend. Averages may be null. Topic arrays contain { topic, score, count }. Trend entries contain { date, score }. See [calculation and visibility rules](INTERVIEWS.md).

GET /api/v1/analytics additionally returns rewards with xp, level, remaining (XP to next level), weekly (answer count since Monday UTC), goal and badges. Each badge contains name, description, progress, target and earned. See [rules](EXPERIENCE.md).

## Unmatched routes

HTTP 404 with application/json. The error object has a machine-readable code and a display message, both strings.

```json
{ "error": { "code": "NOT_FOUND", "message": "Route not found" } }
```

Infrastructure failures may return non-JSON responses. Document authentication, payload constraints, success and failure cases alongside future routes. Prefer additive changes within v1.
