# Interview engine

## Lifecycle

The authenticated user completes onboarding once. The server snapshots preferences and the reviewed setup so later profile edits cannot change a session. A new request UUID represents a new plan. Resending the same request recovers the same record. Reusing the ID with different settings conflicts. Check History after a lost response before creating another plan.

```mermaid
stateDiagram-v2
  [*] --> generating : create
  generating --> ready : all batches saved
  generating --> failed : AI error or expired claim
  failed --> generating : explicit retry
  ready --> active : start
  active --> active : draft, submit or skip
  active --> paused : save and exit
  paused --> active : resume
  active --> completed : confirm after last position
  active --> completed : practice answer or skip
  active --> completed : deadline
  paused --> completed : deadline
  completed --> completed : read or retry failed evaluation
```

One document contains up to 15 questions, the private answer keys, ordered answers, evaluations and one current draft. The next position is the number of recorded answers including skips. The browser cannot set it. Only the next question ID can be answered. Practice uses the same engine with one untimed guided technical question and automatic completion.

Generation uses the shared [AI service](AI.md) in batches of up to five. Mixed interviews start with half technical, rounded up, then behavioral. For 15 this means 5 + 3 technical and 5 + 2 behavioral. Prior text helps avoid paraphrases. Normalized duplicates fail the batch. Each valid batch is saved before requesting another. A retry resumes at the saved count. Opening a record never invokes a model. A saved provider, model or rubric mismatch blocks further AI work until restored.

## Adaptive follow-ups

When enabled, a non-skipped odd-numbered answer can replace the immediately following question if its category matches. This limits follow-ups to at most half the plan. The original question and answer text are user data. Evaluation criteria and feedback are excluded from the follow-up prompt. Model service limits apply to the additional call. No calls on skips, retries or reload.

The durable answer claim locks the next question before any request. The lock uses a 410-second lease for the two sequential model calls. Reads omit that question and writes conflict. The final version-checked save installs a distinct validated question only for the owning job on an active, unchanged, undrafted slot. Failure, stale claims, pauses or expiry retain the plan. Recovery releases a stale lock, marks interrupted evaluation failed and allows explicit evaluation retry. Existing deadlines continue during inference. No score or activity formula changes.

## Durable answers and recovery

```mermaid
sequenceDiagram
  participant UI as Browser
  participant API as Interview service
  participant DB as MongoDB
  participant AI as Shared AI service
  UI->>API: Submit current UUID and answer
  API->>DB: Check owner, state and version, store answer and processing claim
  DB-->>API: Saved, position advanced
  API->>AI: Evaluate saved answer against stored question
  AI-->>API: Validated feedback or safe failure
  API->>DB: Match claim, persist outcome and recompute eligible score
  API-->>UI: Mode-specific view
```

Every lookup includes the authenticated owner. Mongoose version checks serialize competing writes on standalone MongoDB. A conflict reloads and rechecks the transition up to five attempts. A second submit cannot claim the same question. No provider work runs inside that retry loop. Generation and evaluation jobs have distinct IDs and 210-second leases per batch or answer. Reading a record or opening history or analytics recovers expired claims as failed. Retry is explicit, only failed evaluations qualify and the same answer is reused. A late result cannot replace a newer claim. A process crash after inference but before saving can require another inference. No exactly-once guarantee across external systems.

Guided review includes submitted positions. Mock interview mode excludes review until completion, even through direct API requests. Mock **provider** is an independent setting. Its scripted results are labeled and kept separate from live estimates. Failed and processing rows leave the total unavailable. A completed interview stays completed while feedback is retried.

Draft changes queue on the current question after 650 ms of inactivity. Save and exit waits for the last write, then pauses. A page exit attempts a keepalive save. Wait for **Draft saved** before closing. Abrupt tab loss, network loss, expired authentication or competing tabs can lose the latest unsaved edit. The latest accepted draft wins. No answers in Web Storage. Reopen from History after reauthentication or an uncertain write.

The server records a fixed UTC deadline at start for 10, 20, 30 or 45 minutes. It runs through pause, sign-out, backgrounding and restart. Elapsed time includes time away and evaluation waits. The browser approximates remaining time using serverTime and refreshes at zero. Server access enforces expiry even if the browser clock changes. Expiry records the deadline as completion, discards the unsubmitted draft and leaves remaining positions unanswered. No background worker or automatic submission. Untimed sessions have no deadline.

## Scores, activity and recommendations

- coaching-v1 uses integer components from 0 to 100. Technical accuracy, relevance, clarity and completeness each carry 25% for technical questions. Other categories use the latter three at one third each. Clarity includes structure and completeness includes specificity. The server rounds the mean with Math.round. These are educational estimates.
- A completed total is the rounded sum of evaluated question scores divided by configured count. Explicit skips and timed-out positions earn no credit. No total for unfinished records, unresolved evaluation or zero evaluated answers. Only finite completed totals enter averages. Practice and interview means stay separate. The trend shows the latest ten scored interviews in completion order with equal spacing per attempt.
- Groups use provider and rubric. Topic means use individual evaluated answers from completed records including practice and successful rows in partial reports. Topic labels match exactly. At least three evaluations are needed for the top three strengths (mean at least 75) or bottom three revision areas (below 60). Simulated groups describe fixtures only.
- Completed interviews include expired records. Completion rate is rounded completed / started interviews × 100, absent before any start. Practice counts completed single sessions separately. Attempts count all submitted answers including unfinished and failed evaluations, once per question. Skips have their own count. Unanswered positions count as neither.
- The week is today and six preceding UTC calendar days. Each non-skip submission contributes to its submission day. Active days are distinct dates. The current streak ends today or yesterday, otherwise zero. Longest is the largest consecutive run. Local display times in history may fall on another date.
- Up to three deterministic suggestions prioritize repeated weak live topics at beginner level. Then preferred topics and skills with least recent coverage come first. New topics start at beginner level, attempted ones at intermediate and repeated strong live topics at advanced. Mock scores never drive these judgments. No AI call is made.
- Analytics use an owner-only projection without private answer text. Totals are recomputed on demand, so retries, repeated completion and deletion need no counter repair. History is paginated. For large accounts benchmark the full projection and expiry scan before considering aggregation or shared caches.

## Local verification

Use npm.cmd run check from root. HTTP tests launch isolatedMongo(), restart the Express app and reconnect to the same temporary database. This differs from the pending manual restart test against the persistent development service. See [manual journeys](../README.md), [contracts](API.md), [indexes](DATABASE.md) and [open checks](../BUILD_STATUS.md).

Keep future answer formats behind the existing owner and version checks. Introduce a new rubric group before changing scoring. Preserve the preview's separate temporary storage contract. Before any hosted use verify request budgets, proxy behavior, privacy and database recovery.
