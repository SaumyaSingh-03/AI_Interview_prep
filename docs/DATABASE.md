# Database

Phase 1 is stateless. There is no MongoDB connection, schema, collection, index, migration or required URI. Reloading the page runs another connection check.

## Rules for adding persistence

Use Mongoose after a free Atlas M0 eligibility check. Document each schema, version, field default, relationship and index here as it lands. Account ownership must come from verified identity. Scope reads and writes to the owner, test cross-user denial and design indexes around actual queries.

Prefer additive optional fields and safe defaults for old records. For transformations, provide a numbered idempotent script, dry run, affected counts and a tested rollback procedure. Before applying, back up affected data and verify restore on an isolated copy. Test old and new records, reruns, counts, references and retained history. Roll back application code only while the data is compatible. Obtain explicit permission for destructive operations including restoration over live data. Never reset collections on startup or upgrade.
