# Rehearsal interview guide

## Thirty seconds

Rehearsal is a full-stack interview practice app. A candidate chooses a role and topics, answers questions, and can return to a saved session. I can demonstrate how it protects private drafts and keeps a submitted answer even if evaluation fails. The portfolio demo uses scripted feedback. The local language model adapter still needs validation with real weights.

## Sixty seconds

I wanted candidates to be able to practice a complete interview and review what they actually submitted. React handles the forms and interview workspace. Express authenticates requests and MongoDB stores the plan, answers and results. Guided mode shows feedback as you go. Mock interview mode delays feedback until completion. That timing choice is independent of whether responses are simulated. The server saves an answer before requesting evaluation and rejects duplicate submissions. Resume files are read locally, and the user approves the excerpts that can leave the browser. My strongest demonstration is to interrupt a session, reopen it, and explain why the same question and draft come back.

## Two minutes

Start with the problem and walk through a real example. A student preparing for a frontend role chooses five technical questions. They can use their preferences or edit extracted resume details and select a project. The browser sends JSON to the API with an HTTP-only session cookie. The server verifies the signed token and checks the current account version. It validates the plan and stores a request identifier so an accidental second click cannot create a second interview for the same intent.

The service asks one provider at a time for a structured batch. Zod checks the response, the application supplies question IDs and only the candidate-facing text crosses the API. The student submits one answer. MongoDB stores it first. The server can then evaluate it without holding a database transaction open. If another tab tries to answer the same question, a version check and a fresh position check prevent double credit. With adaptation enabled, an eligible next slot stays hidden during inference. If no valid follow-up arrives, the existing question remains available.

At completion the student sees a report. Skips affect the denominator, and unresolved evaluations delay the final score. XP measures activity. It does not certify ability. The implementation uses bounded interview documents and a single backend so it can run with standalone MongoDB. The tradeoffs are process-local limits, growing analytics reads and model quality that still needs genuine measurement. I would verify those and the hosted cookie and recovery paths before opening the service to users.

## Questions to practice

The paths below start in client/src or server/src unless indicated. Try the follow-up aloud before opening the file.

1. **Why a modular monolith?** Express mounts domain routers in app.js. They share one database and deployment while separating AI, accounts, interviews and analytics. Follow-up — What would justify splitting a service?
2. **How does React choose a screen?** App.jsx checks session state and routes to a lazy PracticeApp.jsx. A protected URL waits for session restoration. Follow-up — Why also authorize on the server?
3. **How does a form reach Express?** shared/api.js sends credentialed JSON to /api/v1. Vite proxies development requests. The same-origin production option serves both sides. Follow-up — Why leave VITE_API_ORIGIN empty?
4. **How are requests cancelled?** The resource hook in features/interviews/common.jsx aborts stale reads. shared/api.js combines cancellation with a timeout. A cancelled client request does not undo a committed write. Follow-up — How do you recover a lost response?
5. **What is stored for a password?** modules/auth/auth.service.js uses bcryptjs cost 12 with a salt. Login compares a password to its hash. The original cannot be retrieved by the app. Follow-up — Why use a dummy hash on unknown email?
6. **What is in the JWT?** The signed token contains a subject, version, expiry, audience and issuer. It is signed with HS256. Signing protects integrity, not confidentiality. Follow-up — Why keep the key off the client?
7. **How is a session restored?** useSession.js requests auth/me. middleware/session.js checks the token and loads the matching account and session version. Follow-up — Why does a JWT still need a database read?
8. **What stops token replay after logout?** modules/users/user.service.js increments sessionVersion atomically, invalidating every previously issued session. Password changes do the same. Follow-up — How would device-specific logout differ?
9. **What does HTTP-only mean?** Page JavaScript cannot read the cookie. Browsers can still send it on requests. Production also requires Secure, Path=/, SameSite=Lax and a __Host- name. Follow-up — Can malicious page scripts still perform actions?
10. **What mitigates CSRF?** app.js checks the exact Origin, JSON content type and X-Rehearsal header on writes. CORS limits browser access to responses. Follow-up — Why is CORS insufficient for authorization?
11. **How are collections related?** A user owns many InterviewSession documents through owner. Questions and answers are embedded and connected by questionId. See modules/interviews/session.model.js. Follow-up — Why cap arrays at 15?
12. **How is isolation enforced?** storage.js queries both owner and record ID. The authenticated identity supplies the owner. A different account receives a missing-record response. Follow-up — How do you test cross-account deletion?
13. **Which indexes matter?** Email is unique. Owner and requestId form a unique pair. Owner plus status and deadline help find expired records. config/database.js ensures indexes at startup. Follow-up — Which sorts can still be expensive?
14. **How does creation survive a double click?** Setup.jsx retains a UUID for the reviewed plan. generation.js checks settings on a duplicate key and recovers the existing record or conflicts. Follow-up — Why reject different settings with the same ID?
15. **Describe the states.** Generating becomes ready or failed. Ready starts active. Pause and resume switch active and paused. Completion closes answering. See state.js. Follow-up — When does practice finish?
16. **What happens on a refresh?** Workspace.jsx reads the saved record and current draft. Debounced saving leaves a small window for unsaved edits. Follow-up — Why explicitly save on pause?
17. **Can pausing stop a timer?** No. A server deadline survives exit and recovery checks enforce expiry. The displayed countdown is advisory. Follow-up — How does History recover overdue sessions?
18. **What prevents simultaneous submissions?** answers.js validates the current question. storage.js retries version conflicts on a fresh document. A repeated question no longer matches. Follow-up — Why keep inference outside the retry loop?
19. **How are model failures handled?** An answer and job ID are durable before evaluation. A failed job can be retried using the original text. A stale result cannot replace a newer claim. Follow-up — Can an interrupted external call happen twice?
20. **How do follow-ups work?** adaptive.js considers an odd-numbered submission and a next slot of the same category. A lock hides that slot until replacement or recovery. Count and difficulty stay fixed. Follow-up — What if a provider times out?
21. **How is feedback delayed?** views.js omits review from unfinished mock interviews. Guided mode exposes submitted rows. The visible question excludes answer keys. Follow-up — What if someone calls the results endpoint directly?
22. **How are scores computed?** modules/ai/prompts.js rounds the mean of applicable dimensions. Nontechnical accuracy is null. state.js divides evaluated totals by planned count. Four scores of 80 and one skip give 64. Follow-up — What about unresolved answers?
23. **How are analytics kept honest?** statistics.js separates provider and rubric groups and distinguishes practice. Simulated activity counts, while fixture scores do not supply live recommendations. Follow-up — What happens after deletion?
24. **Why does XP resist duplicate awards?** achievements.js derives five XP per submitted answer and twenty per fully answered interview. A five-answer completion earns 45. There is no client award command. Follow-up — Why can XP decrease?
25. **How are weekly goals different from activity?** The goal starts Monday UTC. The chart covers seven rolling dates. Only the progress bar is capped. Follow-up — What would local time zones change?
26. **How is a PDF processed?** features/resume/documents.js uses PDF.js text streams in a disposable worker. A scanned page may lack text. Users can paste text instead. Follow-up — Why avoid OCR here?
27. **Why treat DOCX as a ZIP?** The worker reads bounded Word XML with a SAX parser, rejecting DTDs and encrypted archives. It never executes Word macros. Follow-up — Why bound expanded bytes separately?
28. **Which resume data persists?** The original file stays local. The optional profile is private. Approved interview context is retained for generation retries until ready. History may retain derived questions after profile deletion. Follow-up — How can a user remove those too?
29. **How are photographs stored?** The browser crops to 160 by 160 RGB pixels and the server encodes a private PNG on the account. This removes original metadata and avoids ephemeral disk. Follow-up — Why is the avatar request limit different?
30. **How do you change models?** modules/ai/config.js and providers/index.js select an adapter. Existing sessions check provider, model and rubric compatibility. Follow-up — Why prohibit automatic mock fallback?
31. **How are prompts protected?** Fixed system instructions are separate from JSON evidence. The model has no application tools. Validation reduces risk but cannot prove factual correctness. Follow-up — What could a misleading resume still do?
32. **How do you validate results?** contracts.js checks strict keys, counts, bounded scores, duplicate text and evidence terms. The server computes totals. Follow-up — Can matching one term prove grounding?
33. **How do you keep model usage bounded?** service.js applies timeouts, concurrency, a UTC daily attempt budget and bounded retries. Counters reset on process restart. Follow-up — What changes with multiple replicas?
34. **How is persistence tested safely?** server/testing/isolated.js starts a temporary real mongod. Closing and reopening the app against it tests storage across app restart. Follow-up — Why does that not establish backup recovery?
35. **How would you deploy it?** Build client/dist, serve it alongside Express over one HTTPS origin, and use a private hosted database. Verify proxy client identity, deep links, flags and cookie forwarding. Follow-up — Why can a hosted API not use localhost on your laptop?
36. **How do you know the AI works?** Fixtures test application flow and fake transports test protocol handling. Real evaluation quality and latency remain unknown. Follow-up — How would you compare relevant, incomplete and unrelated answers?

## Ownership and honest presentation

Identify what you personally designed, reviewed, tested or debugged. Describe the role of Codex in drafting code and tests. Show one real change you understand, explain its tradeoff, and run its regression test. Avoid claiming sole authorship or live evaluation quality. If asked about future work, distinguish reliability gates in [the checklist](RELEASE.md) from ideas in [the roadmap](../ROADMAP.md).
