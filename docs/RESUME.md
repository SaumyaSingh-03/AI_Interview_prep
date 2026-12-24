# Resume preparation and local AI

## Start the application

With the existing MongoDB service running, use `npm.cmd run dev` from the repository root. Open http://localhost:5173. For a new checkout use `npm.cmd ci` and `node server/scripts/setup-env.js` first. Keep the existing server/.env. The default mock needs no model.

Choose New interview → My resume. Select a text PDF or DOCX, drop one on the file control, or paste relevant sections. Check the extraction, edit fields, remove irrelevant skills and deselect projects. Use Enter or Add for new skills. Set focus areas, category, mode and difficulty. Adaptive follow-ups are optional for both standard and resume interviews. Review the exact excerpts and authorize generation. Practice remains one question.

## Processing and consent

- Only the browser receives the original file. A disposable module worker checks the signature and extracts text. File selection checks extension, MIME if supplied and byte size. The default is 5 MiB. Set VITE_RESUME_MAX_MB to a whole number from 1 to 5 in client/.env to reduce it. No document HTML, URLs, scripts, macros, OCR or attachments are rendered or executed.
- PDF.js uses text streams for at most 12 pages. ZIP and SAX parsing avoid converting Word files into HTML. DOCX supports UTF-8 WordprocessingML, up to 300 entries, 16 MiB total declared expansion, a streamed 2 MiB main XML cap, 80 levels, 50,000 elements and up to 12 reported pages. Word pagination markers are optional. Encrypted archives, macro binaries, DTDs, broken XML and invalid signatures are rejected. The worker has a 15-second deadline. Both paths limit extracted text to 24,000 characters. This is not a process memory sandbox. Scanned, password-protected, unusual layouts or complex documents may need pasted text.
- Headings and separators identify likely sections. The parser skips likely contact, ID and instruction lines and limits each field. It may omit relevant text, keep a name or misgroup projects. Always remove private or inaccurate details. No protected attributes are inferred. A local model can suggest verbatim skill candidates from reviewed excerpts on request. Suggestions are unverified and require manual selection.
- Saving a reusable profile is a separate explicit action. Clearing the review clears browser state. Deleting the reusable profile leaves the open review and existing interviews intact. Generation stores only selected structured context for retries with explicit consent, then removes it once the plan is ready. Failed or interrupted plans keep that context until successful generation or deletion. A digest binds retries to the approved input. Generated questions, topic labels, answers and reports can contain personal details. Delete affected interviews from History to remove those records too.

## Local model setup on Windows

Hardware observed on this machine was an Intel Core i3-1215U (6 cores, 8 logical processors), Intel UHD integrated graphics, 8 GiB installed RAM and about 155 GiB free disk. Free physical memory was only about 0.54–0.85 GiB during checks. The integrated GPU shares memory. No local inference executable, model in checked locations, active endpoint or configured AI provider was detected.

[Qwen2.5-1.5B-Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) under Apache 2.0 is a reasonable CPU trial. The [Q4_K_M file](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/main) is 1.12 GB. Reserve about 2–3 GB of disk for the file, runtime and temporary files. Free several GiB of RAM before trying it. These are planning estimates. No quality or speed is established. Do not rely on this small model to grade technical answers accurately.

1. Only after choosing to download the model, obtain a trusted Windows CPU build from [llama.cpp releases](https://github.com/ggml-org/llama.cpp/releases) and the Q4_K_M GGUF from the official model page. Verify provenance, hashes and terms. Keep both outside this repository. No service account, cloud API or billing is needed. The following example uses a private folder under your user profile.
2. Create a dedicated random local token outside the repository once. Keep the key file private. In PowerShell, with the runtime and model in that folder, run

```powershell
$local = Join-Path $HOME 'RehearsalLocal'
$keyFile = Join-Path $local 'server.key'
if (!(Test-Path -LiteralPath $keyFile)) {
  node -e "require('node:fs').writeFileSync(process.argv[1],require('node:crypto').randomBytes(32).toString('hex'),{flag:'wx'})" $keyFile
}
& "$local\llama-server.exe" -m "$local\qwen2.5-1.5b-instruct-q4_k_m.gguf" --alias rehearsal-local --host 127.0.0.1 --port 8080 --api-key-file $keyFile -c 4096 -np 1 -t 4
```

3. In an editor, add these settings to the existing ignored server/.env, preserving other values. Set AI_API_KEY privately to the exact contents of server.key. Never put it in client files or chat. Check the [server options](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) for your build.

```dotenv
AI_PROVIDER=llamacpp
AI_MODEL=rehearsal-local
AI_BASE_URL=http://127.0.0.1:8080
AI_API_KEY=<copy the private token here>
AI_REQUEST_TIMEOUT_MS=60000
AI_MAX_RETRIES=0
AI_MAX_OUTPUT_TOKENS=2048
AI_MAX_CONCURRENT_REQUESTS=1
AI_DAILY_REQUEST_LIMIT=50
```

4. Restart the application with `npm.cmd run dev`. Keep the inference service private and local. Start with short excerpts and five questions. Long prompts and larger sets may exceed the context or timeout. Shorten inputs or increase context only if memory permits. To return to fixtures set AI_PROVIDER=mock and clear AI_API_KEY and AI_BASE_URL. Existing sessions require the original model to continue AI work.
5. Verify the local label. Time five technical and five HR questions, a synthetic project interview, a contextual follow-up and responses to strong, incomplete and irrelevant answers. Check grounding, score ordering, factual accuracy and latency manually. Record failures without storing private answers. Tests and CI use doubles and do not establish these outcomes.

The loopback address refers to the Express machine. Hosted Express cannot reach a developer's laptop this way. Do not tunnel or publicly expose the inference server. A hosted live model and production verification remain outside this phase.
