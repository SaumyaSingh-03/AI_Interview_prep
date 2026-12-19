# HTTP API v1

## GET /api/v1/health

Public liveness check. No authentication, body, query parameters or required headers. A successful request returns HTTP 200, application/json and Cache-Control: no-store.

```json
{ "status": "ok", "service": "rehearsal-api" }
```

Both fields are required strings with the literal values above. The client accepts additional fields. It shows API unavailable on a failed request, eight-second timeout, malformed JSON or contract mismatch. The refresh button retries. Success confirms Express reachability only.

## Unmatched routes

HTTP 404 with application/json. The error object has a machine-readable code and a display message, both strings.

```json
{ "error": { "code": "NOT_FOUND", "message": "Route not found" } }
```

Infrastructure failures may return non-JSON responses. No protected endpoints exist. Document authentication, payload constraints, success and failure cases alongside future routes. Prefer additive changes within v1.
