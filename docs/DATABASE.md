# Database

The API uses one Mongoose connection per process, a pool of up to ten connections, five-second selection and connection timeouts and a ten-second socket timeout. Startup awaits User.createIndexes() before listening. It does not drop indexes or reset records. Readiness reflects the driver connection state and can lag a network failure until the driver detects it.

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
| onboardingComplete | Boolean false until the complete preferences endpoint succeeds. |
| createdAt, updatedAt | Mongoose timestamps. |

One user document holds the small preference set. No joins, roles or separate session collection. Normal profile edits cannot set email, account ID, hash, version or completion directly. No Phase 1 data migration is required. Use a dedicated database. If conflicting email data prevents index creation, stop and investigate with a backup. Do not delete records to make startup pass.

## Outstanding persistence and recovery checks

- Manual local restart test remains open. With a dedicated test account on the persistent development database, save a profile and preferences, sign out, fully stop the app and start it again against the same database. Sign in again and compare saved fields. Do not reset MongoDB or change existing user records.
- Hosted database verification remains open. Confirm connection, unique index creation, access restrictions and persistence using a dedicated test account on an approved free cluster.
- Backup and recovery remain unverified. Choose a no-cost backup method, document retention and access controls, store protected backups outside Git and restore into a separate empty database. Compare counts, user IDs, preferences and indexes, verify test login and record the recovery time. Never restore over live data without permission.

## Rules for adding persistence

Recheck free Atlas eligibility before any remote integration. Document each schema, version, field default, relationship and index here as it lands. Account ownership must come from verified identity. Scope reads and writes to the owner, test cross-user denial and design indexes around actual queries.

Prefer additive optional fields and safe defaults for old records. For transformations, provide a numbered idempotent script, dry run, affected counts and a tested rollback procedure. Before applying, back up affected data and verify restore on an isolated copy. Test old and new records, reruns, counts, references and retained history. Roll back application code only while the data is compatible. Obtain explicit permission for destructive operations including restoration over live data. Never reset collections on startup or upgrade.
