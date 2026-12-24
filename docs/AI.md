# AI architecture

## Boundary

The signed-in preview calls /api/v1/ai through the existing credentials-aware client. Express verifies origin, JSON, CSRF marker, cookie and current account before the preview limiter. The router selects only role, level, up to five skills and goals from the saved profile. The client supplies category, difficulty and count. No client-provided account ID, question text, score, model, rubric or provider is accepted.

```mermaid
flowchart LR
  UI[React preview] --> API[Protected AI router]
  API --> Store[Temporary question keys]
  API --> Service[AI service]
  Service --> Prompts[Versioned templates and Zod contracts]
  Service --> Adapter[Provider interface]
  Adapter --> Mock[Scripted fixture]
  Adapter --> Local[Optional local Ollama or llama.cpp]
  Service --> Usage[Metadata only]
```

Only one adapter is selected. The AI service has no Express or MongoDB dependency. Future features can call createAI(config).generateQuestions(settings) and evaluateAnswer({ question, answer }) using a shared service instance. The internal question includes private reference points and criteria. The preview store and interview views project candidate-safe fields. Evaluate using the server-owned question. Never accept answer keys from a browser.

## Persistent practice

The [interview engine](INTERVIEWS.md) reuses the same service and daily attempt budget. Its validated questions and private keys live in owner-scoped MongoDB records. A batch can include selected topics, offset and prior question text. The expanded mock bank supplies up to 15 distinct technical, HR or behavioral templates per category. Practice selects a template using the request UUID. Fixture scoring uses answer length and uncertainty cues. It cannot assess correctness.

## Server settings

Existing server/.env files need no changes for mock mode. Restart the backend after edits. Invalid settings stop startup. No model downloads, cloud accounts or API calls are part of setup.

| Variable | Default | Constraint |
| --- | --- | --- |
| AI_PROVIDER | mock | mock, ollama or llamacpp |
| AI_MODEL | empty | Required installed model name or alias for real adapters. Mock uses fixture-v1. |
| AI_API_KEY | empty | Required only for llamacpp. Use a dedicated local bearer token. Other modes reject nonempty values. |
| AI_REQUEST_TIMEOUT_MS | 10000 | 100–60000 per attempt |
| AI_MAX_RETRIES | 1 | 0–2 retries after first attempt |
| AI_MAX_OUTPUT_TOKENS | 2048 | 128–4096, sent as num_predict or max_tokens |
| AI_MAX_CONCURRENT_REQUESTS | 2 | 1–8 logical operations per app, including retry waits |
| AI_DAILY_REQUEST_LIMIT | 50 | 1–1000 provider attempts per app per UTC day including retries and mock calls |

Mock responses are scripted. Uncertain or short answers receive a lower example score. Longer answers receive another fixture. These values have no evidentiary value and must never feed progress analytics. Identical input gives identical content, with fresh server UUIDs. Tests inject mockProvider with success, timeout, rateLimit, empty, invalid or failure. HTTP requests cannot choose a failure scenario.

## Optional local inference

No hosted provider has been activated. The real adapter uses Node 22 fetch with the documented [Ollama chat API](https://docs.ollama.com/api/chat) on fixed IPv4 loopback port 11434, redirects disabled. It sends a [JSON Schema format](https://docs.ollama.com/capabilities/structured-outputs), non-streaming messages, zero temperature and a generation limit. No model ID is hardcoded.

Use only a trusted installation on the backend machine. Confirm hardware capacity, model license and eligibility first. Enable [local-only mode](https://docs.ollama.com/faq) in Ollama, restart it and verify an installed local model with ollama list. Set AI_PROVIDER=ollama and AI_MODEL to that exact local name in server/.env. Leave AI_API_KEY empty. Cloud-labeled model names are rejected. A local alias alone cannot establish where an independently configured daemon runs inference. Do not use a remote relay. Set AI_PROVIDER=mock explicitly to return to offline fixtures. There is no automatic fallback. Live inference and model-specific schema support remain unverified.

For an authenticated local endpoint, the optional [llama.cpp server](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) adapter uses AI_BASE_URL (default http://127.0.0.1:8080, numeric IPv4 loopback only, port 1000–65535, no path) and /v1/chat/completions with schema-constrained JSON. Use a trusted local-only server, authorized model and API key file outside the repository. Configure AI_PROVIDER=llamacpp, AI_MODEL matching the server alias and AI_API_KEY matching a unique local token (16–256 printable ASCII characters without spaces). Never reuse a cloud credential or a JWT key. Requests refuse redirects. The server must be running on the same machine as Express. Verify the process identity before configuring secrets. No llama.cpp installation or model download is included.

## Prompt and rubric versions

The local llama.cpp health check uses GET /health without credentials, rejects redirects and times out after two seconds. It indicates HTTP availability only. Schema support and model quality need real inference. See [local setup](RESUME.md). The skills-v1 prompt accepts reviewed fields only and returns up to 12 names of at most 50 characters. Candidates absent from the evidence are filtered before display. The skills endpoint requires a local model. No original file is passed to inference.

- questions-v3 adds natural phrasing, approved resume evidence and same-difficulty contextual probes. It supports optional topics, offset and previous questions and selects technical (concepts, practical tasks, scenarios), HR (introductions, teamwork, communication, goals and leadership), behavioral (past examples and conflict resolution) or situational (hypothetical decisions). Inputs include role, level, selected skills, goals, category, difficulty and exact count. Each item requires text, category, difficulty, topic, expectedPoints and evaluationCriteria. UUIDs come from Node after validation.
- evaluation-v3 requires specific evidence, forbids length-only rewards and invented mistakes, and asks for missing or incorrect concepts and accounts for structure and specificity. It uses question content, private points, criteria and the submitted answer. feedback-v1 requests specific strengths, improvements, suggested structure and an illustrative answer. These run together in one call.
- coaching-v1 uses 0 for absent evidence, 50 for partial evidence and 100 for complete evidence. The server computes the rounded arithmetic mean of integer component scores, excluding null HR/behavioral/situational technical accuracy. The model cannot supply the total. Scores are coaching estimates. Check technical claims independently.
- The system message contains fixed instructions. Only the user message holds JSON-encoded input. No tools, file access, database handles or account credentials are supplied to the model. Candidate output is rendered as React text. Strict schemas and a limited sensitive-topic screen reduce risk but cannot ensure factual correctness, fairness or resistance to all prompt injection. Never enter sensitive details.

## Limits and failure handling

Zod rejects extra or missing fields, type mismatches, invalid score ranges, wrong count/category/difficulty and duplicate question text after case, Unicode and punctuation normalization. This cannot detect all paraphrases. Limits include 16 KiB input HTTP bodies, 3000-character answers, five questions per provider call, 64 KiB provider envelopes and 32 KiB generated JSON. Questions and feedback are subject to additional field limits in contracts.js.

The service aborts timed-out calls. Transient failures use exponential delay starting at 200 ms plus jitter. Retry-After takes precedence when longer. A requested delay above three seconds is returned to the caller without a further automatic retry. Invalid structured output gets at most one fresh attempt. Permanent configuration errors, blocked content and exhausted local quotas do not trigger retries. Provider errors are sanitized.

The authenticated preview router permits 12 requests per account per minute across its routes. Daily limits are shared across accounts. The bounded map holds at most 500 private questions keyed by UUID and owner for up to 15 minutes of access. Expired entries are removed on subsequent writes. Oldest entries can be evicted earlier. The preview does not persist answers or feedback. Interview and practice sessions do. Reloading loses the UI draft. Server restarts clear keys and counters. Before scaling, use shared atomic quota accounting and owner-scoped expiring storage or reviewed durable records. Local counters are not financial guarantees.

Each service call emits provider, configured model, operation, category, duration, outcome, retries, timestamp and any supplied token counts. Mock does not invent token counts. Tracking failures do not break completed requests. No raw prompts, responses, answers, cookies or keys belong in logs.

## Testing and extension

Run npm run check. Backend tests use injected fixtures, fake fetch for both local adapters and isolatedMongo() for authenticated HTTP tests. React tests cover mock labeling, safe text, session loss and errors. CI requires no model or key. The live adapter is rejected by readConfig in test and CI environments.

For another adapter, review eligibility, hard no-spend limits, licensing, retention and explicit disclosure before activation. Implement complete({ kind, messages, format }, { signal }) returning { text, inputTokens?, outputTokens? }. Honor cancellation, bound responses, translate failures to AIError and leave retries to service.js. Register it in providers/index.js and extend config validation, mode disclosure, contract tests and documentation. Version prompt or rubric changes and keep incompatible scores separate.
