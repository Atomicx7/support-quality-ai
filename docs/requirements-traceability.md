# Assessment requirements traceability

Legend: **Implemented in demo** means an application path, API or test exists; it does not mean production-scale operational hardening. Mock values and known limitations are called out instead of being presented as live AI work.

| Requirement | Evidence in this repository | Status / caveat |
|---|---|---|
| Five roles; API-level permissions and organization isolation | `server/domain.ts`, `server/index.ts` auth/tenant/permission middleware, `server/api.test.ts` | Implemented. Support Agents are restricted to their assigned conversations. Sessions are in-memory and seeded credentials are demo-only. |
| Dashboard metrics | `/api/dashboard`, `Overview` | Implemented with seeded volume, scores, review/violation counts, AI accuracy, tokens, estimated costs and latency. Usage/cost and trend charts include synthetic fixtures. |
| JSON/CSV/TXT conversation import and phone/email/chat transcripts | `/api/conversations/import-file`, `Conversations`, `Modal` | Implemented for bounded text files; CSV supports quoted cells. No call audio transcription, OCR or arbitrary binary upload. |
| Knowledge base / RAG | `/api/knowledge`, `server/database.ts`, `server/index.ts:evidenceFor`, `KnowledgeBase` | Tenant-scoped document text, 128-d hashed-vector + lexical retrieval, citations and pgvector storage. The hashing fallback is not a learned embedding and has limited semantic quality. |
| Configurable criteria, weights, thresholds, mandatory checks | `/api/criteria`, `CriteriaModal`, `weightedScore`, `violatesMandatory` | Implemented; immutable draft versions and publish action. Weighted total and mandatory fail are application-computed. |
| Explainable AI evaluation and claim verification | `evaluateConversation`, structured schema validator, evaluation drawer | Implemented in deterministic mock mode and optional OpenAI-compatible mode. Findings distinguish verified/unsupported/contradicted/potential violation/insufficient evidence. No unsupported claim is treated as verified merely because the model says so. |
| Human review with original result preserved | `/api/evaluations/:id/review`, `EvaluationDetail` | Implemented for criterion scores/findings, note and approve/reject; AI original stays separate from human result. |
| Prompt management/version/test/publish | `/api/prompts`, prompt table/sandbox | Create immutable versions, test against a conversation without persisting a production evaluation, publish/retire. Editing is represented by creating a new version. |
| Model comparison, two configurations | `/api/model-comparison/run`, `ModelLab` | Side-by-side on the same selected conversation, two deterministic configs, score/findings/latency/tokens/cost. Optional real model comparison requires provider setup. |
| Evaluation datasets separate from production | `/api/datasets`, `/api/datasets/:id/cases`, `/api/regression` | Reviewer-authored, tenant-scoped expected cases; cases are stored separately from production evaluations. |
| Regression metrics and promotion gate | `/api/regression/run`, `/api/regression/:id/promote`, `docs/evaluation-results.*` | Accuracy, precision, recall, score MAE and agreement; promotion checks thresholds on the server. The seeded lower-cost candidate loses a violation-class recall case and is blocked. |
| Async batch, retries, cancellation, duplicate prevention | `/api/evaluations/queue`, `/api/jobs`, background worker | Queue multiple conversations, reuse active jobs, skip duplicate evaluation records, cancel queued work, bounded manual retry. Single-process worker is intentional and documented; not multi-replica queue semantics. |
| AI execution observability | `/api/observability`, Analytics execution log, evaluation drawer | Execution IDs, provider/model/prompt, latency, token and estimated cost, per-stage trace fixture and failures. Seeded stage timings are demo telemetry, not distributed traces. |
| Quality/complaint/compliance/review/cost analytics and filters | `/api/reports`, Analytics | Date, channel, criterion and model filters; recurring transcript tags, disagreement and per-model costs. Trend values are seeded examples. |
| Timeout/rate-limit/structured validation and prompt-injection/cross-tenant protections | `evaluateConversation`, `validateModelResult`, API tenant checks, `server/api.test.ts` | Optional live adapter has a 12 s timeout and one retry for 429/5xx; output fails closed on malformed JSON, missing/duplicate criteria and unauthorized citations. |
| 20+ reference scenarios with actual results, latency and cost | `server/domain.ts`, `docs/evaluation-results.md/json` | 24 fake scenarios with per-case baseline/candidate findings, scores, latency, tokens and estimated costs. These are reproducible mock fixtures, not live LLM benchmark data. |
| Required seed counts | `buildSeedState`, `npm run seed` | 3 orgs, 20 users, 21 docs, 100 conversations, 6 criteria configs, 9 prompt versions (3/org), 36 completed/reviewed evaluation records, 24 reference cases. |
| Automated tests | `server/*.test.ts` | 18 tests currently cover tenant/RBAC, scoring, prompt/criteria versioning, human review, dataset isolation, queue processing/dedup/retry/cancel, schema validation and promotion gate. |
| Docker, `.env.example`, README, architecture | `Dockerfile`, `docker-compose.yml`, `.env.example`, `README.md`, `docs/architecture.md` | Included. No real provider key or real customer data is needed. Docker execution depends on Docker availability. |
| Screen recording and Google Drive public viewer link | `docs/demo-script.md` | **Manual submission step outstanding:** record 5–10 minutes, upload and set Anyone-with-link viewer access. |
| Public GitHub repository and meaningful commits | Existing repository/current branch | Need push/submit from the assessment branch as appropriate; no public video link is created here. |

## Explicit non-goals for this time-boxed submission

No SSO, paid infrastructure, speech-to-text, OCR, multi-replica queue, production-grade embedding model, scheduled jobs, OpenTelemetry/Langfuse, MCP, automatic sampling or consensus pipeline. These are extension points, not claimed features.
