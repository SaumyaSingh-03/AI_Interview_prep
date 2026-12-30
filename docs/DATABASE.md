# Database

The API uses one Mongoose connection per process, up to ten pooled connections and a ten-second socket timeout. Standard URIs keep five-second selection and connection budgets. SRV URIs use 20 seconds for server selection and 12 seconds per connection. One fresh connection attempt after a one-second delay is allowed for selected transient network and DNS failures. These budgets exclude initial DNS discovery and index work. Authentication and index errors do not trigger application retries.

Startup awaits both User.createIndexes() and Session.createIndexes() before listening. It does not drop indexes or reset records. Readiness reflects the driver connection state and can lag a network failure until the driver detects it.

## Startup triage

Start one root npm.cmd run dev. Wait for the API ready message. If startup fails, Node watch may stay alive waiting for edits alongside Vite. Stop that workflow with Ctrl+C before retrying. Check both ports with Get-NetTCPConnection -State Listen -LocalPort 3000,5173. A Vite proxy failure can simply mean there is no backend listener. EADDRINUSE instead means the bind failed. Never stop unrelated processes.

Development diagnostics report the failing stage and allowlisted codes only. querySrv or queryTxt failures call for checking the active DNS resolver and network. ECONNRESET or a TLS network error calls for checking the network path and cluster state. In Atlas Network Access confirm the current authorized egress IP is listed. Preserve TLS and restrictive access rules. Check database grants if code 13 occurs and credentials if code 18 occurs. Never paste full driver errors or connection details into logs. Test direct and proxied /api/v1/ready separately.

## Phase 5.5A additions

The optional select-disabled users.resume field stores only a validated private profile under the current identity and session version. Unsetting it leaves existing interview records untouched. A resume interview retains a SHA-256 resumeDigest to compare retried creation requests and temporary approved resume excerpts until ready. Adaptive sessions add adaptive, pendingFollowUp, followUps (installed question IDs) and fallbackAt. Old records continue with adaptation off. No migration or new index. Back up before rollback and finish pending jobs on compatible code. Older code cannot honor these locks. See [retention rules](RESUME.md).

## users collection

| Field | Storage and purpose |
| --- | --- |
| _id | Generated ObjectId, serialized as id. Future collections can reference this stable owner. |
| email | Required trimmed lowercase email with unique index. Concurrent duplicates return 409. |
| fullName | Required trimmed 2–80 character name. |
| passwordHash | Required 60-character bcrypt hash excluded from ordinary queries. |
| sessionVersion | Private nonnegative number, initially zero. Increment invalidates prior tokens. |
| targetRole, preparationGoals | Strings defaulting to empty, maximum 100 and 500 characters respectively. |
| experienceLevel, interviewType | Empty until set. Allowed values in API.md. |
| technicalSkills | Empty array by default. Up to 20 strings of at most 50 characters. |
| preferredTopics | Optional defaults to [], up to five distinct 1–50 character strings at the API boundary. |
| weeklyGoal | Integer 1–100, default 10 answers per Monday–Sunday UTC week. |
| avatar, avatarRevision | Optional private PNG Buffer excluded from ordinary queries and nullable UUID for the current owner's image. Replacing rotates the UUID. Removing clears both fields. |
| onboardingComplete | Boolean false until the complete preferences endpoint succeeds. |
| createdAt, updatedAt | Mongoose timestamps. |

One user document holds the small preference set. Authentication needs no separate token collection. Normal profile edits cannot set email, account ID, hash, version or completion directly. No Phase 1 data migration is required. Use a dedicated database. If conflicting email data prevents index creation, stop and investigate with a backup. Do not delete records to make startup pass.

## interviewsessions collection

InterviewSession references users._id through owner. One bounded document covers an interview or single practice record. It stores a client request UUID, title, profile snapshot (role, experience, goals and skills), kind, category, topics, mode, difficulty, count, minutes, provider, model, prompt and rubric versions, status, optional generation job, lease and failure code, draft, nullable overall, timestamps and optional startedAt, deadline, expired and completedAt. updatedAt represents last saved activity.

Questions store a generated UUID, text, category, topic, difficulty, private expected points and evaluation criteria. Answers inherit owner and session, reference the question UUID, and hold optional text, submission time, status, job, lease, safe failure code and validated feedback. Ordered arrays have a maximum of 15 positions. The answer ID check and Mongoose optimistic concurrency prevent duplicate positions. No transaction or replica set is required. See [lifecycle](INTERVIEWS.md).

- Default _id lookup always includes owner at the service boundary.
- Unique (owner, requestId) prevents replayed creation.
- (owner, kind, updatedAt descending, _id descending) supports recent paginated history.
- (owner, status, deadline) supports state and deadline checks. Search, score sorting and recovery of stale jobs can require further scans within an account.

No data rewrite is required. Existing users receive the optional topic default. Rolling back the application should leave new documents and indexes in place. Do not remove records to resolve conflicts. Confirm backup and restore of sessions, embedded answers, owners and indexes as well as accounts before release.

Phase 5 adds no collections or indexes. Old users work without a backfill. Include photo bytes in protected backup planning. Rewards derive from existing owner sessions and disappear as the underlying activity is deleted. No award ledger or score schema changes.

## Outstanding persistence and recovery checks

- Manual local restart test remains open. With a dedicated test account on the persistent development database, save a profile and preferences, sign out, fully stop the app and start it again against the same database. Sign in again and compare saved fields. Do not reset MongoDB or change existing user records.
- Hosted database verification remains open. Confirm connection, unique index creation, access restrictions and persistence using a dedicated test account on an approved free cluster.
- Backup and recovery remain unverified. Choose a no-cost backup method, document retention and access controls, store protected backups outside Git and restore into a separate empty database. Compare counts, user IDs, preferences and indexes, verify test login and record the recovery time. Never restore over live data without permission.

## Rules for adding persistence

Recheck free Atlas eligibility before any remote integration. Document each schema, version, field default, relationship and index here as it lands. Account ownership must come from verified identity. Scope reads and writes to the owner, test cross-user denial and design indexes around actual queries.

Prefer additive optional fields and safe defaults for old records. For transformations, provide a numbered idempotent script, dry run, affected counts and a tested rollback procedure. Before applying, back up affected data and verify restore on an isolated copy. Test old and new records, reruns, counts, references and retained history. Roll back application code only while the data is compatible. Obtain explicit permission for destructive operations including restoration over live data. Never reset collections on startup or upgrade.
