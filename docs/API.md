# HTTP API v1

## GET /api/v1/health

Public liveness check. No authentication, body, query parameters or required headers. A successful request returns HTTP 200, application/json and Cache-Control: no-store.

```json
{ "status": "ok", "service": "rehearsal-api" }
```

Both fields are required strings with the literal values above. The client accepts additional fields. It shows API unavailable on a failed request, eight-second timeout, malformed JSON or contract mismatch. The refresh button retries. Success confirms Express reachability only.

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
| POST /users/onboarding | Protected. All five preference fields | 200 updated user, onboardingComplete true |

User responses have one top-level user object with string id, fullName, email, targetRole, experienceLevel, interviewType, preparationGoals, createdAt and updatedAt (ISO dates), string array technicalSkills and boolean onboardingComplete. No passwords, hashes, session versions or JWTs in JSON.

Names accept 2–80 characters including letters, spaces, periods, hyphens and apostrophes. Email is trimmed and lowercased, maximum 254 characters. New passwords require 12 characters after trimming for length and at most 72 UTF-8 bytes. Passwords are hashed exactly as entered. Current and new values must differ.

Preferences are nonempty trimmed values. targetRole is up to 100 characters, experienceLevel is student, entry, mid or senior, technicalSkills contains 1–20 distinct strings of 1–50 characters, interviewType is technical, hr or both and preparationGoals is up to 500 characters.

Errors use the envelope below. Codes include 400 INVALID_INPUT, 401 INVALID_LOGIN or SESSION_INVALID, 403 CSRF or WRONG_PASSWORD, 409 EMAIL_TAKEN, 413 TOO_LARGE, 415 JSON_REQUIRED, 429 RATE_LIMIT, 500 INTERNAL and 503 UNAVAILABLE. Registration, login and password change share 15 attempts per IP every 15 minutes including successes.

## AI preview under /api/v1/ai

All three routes require a current session. The write rules above also apply here. Every success returns 200 and includes mode (mock, ollama or llamacpp). All three share 12 requests per account per minute.

| Route | Request | Response fields in addition to mode |
| --- | --- | --- |
| GET /mode | None | None |
| POST /questions | category (technical, hr, behavioral or situational), difficulty (beginner, intermediate or advanced), optional integer count 1–5 default 1 | questions array of { id, text, category, difficulty, topic } |
| POST /evaluate | questionId (UUID from generation), answer (trimmed 1–3000 characters) | feedback and rubricVersion (coaching-v1) |

Generation uses completed profile preferences. Reference points and evaluation criteria stay on the server. Question IDs expire after 15 minutes, on eviction or on process restart. Foreign and unknown IDs return the same error. No interview records are created.

Feedback contains overall, technicalAccuracy, relevance, clarity and completeness (integers 0–100 with technicalAccuracy null outside technical questions), strengths, improvements and suggestedStructure (arrays of strings), plus improvedAnswer (string). Overall is calculated by the server. Mock scores are illustrative.

Errors use the standard envelope. Additional responses include 404 AI_EXPIRED, 422 PROFILE_REQUIRED or AI_BLOCKED, 429 AI_BUSY or AI_DAILY_LIMIT, 502 AI_INVALID_OUTPUT, 503 AI_CONFIG or AI_UNAVAILABLE and 504 AI_TIMEOUT. See [AI limits and versions](AI.md).

## Unmatched routes

HTTP 404 with application/json. The error object has a machine-readable code and a display message, both strings.

```json
{ "error": { "code": "NOT_FOUND", "message": "Route not found" } }
```

Infrastructure failures may return non-JSON responses. Document authentication, payload constraints, success and failure cases alongside future routes. Prefer additive changes within v1.
