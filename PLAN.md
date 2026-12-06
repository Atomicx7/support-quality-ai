# Practical Assessment — Build Plan

## Assessment readout

This is an end-to-end, multi-tenant quality assurance product, not just a chat-with-documents demo. The strongest submission will demonstrate one auditable path from imported conversation → tenant-scoped policy evidence → explainable AI evaluation → deterministic score → human correction → reference-set regression gate. The new, cheaper model failing that gate is the central story; the UI and README should make it easy to verify.

**Current repository:** effectively a blank starter (`README.md` only); no existing stack or functionality to preserve.

**Time constraint:** deadline is Monday, 7 December 2026 at 6:00 PM IST (12:30 UTC). With the stated current date of Saturday, 5 December, treat this as roughly a two-day build. A complete enterprise-grade interpretation is not realistic; aim for a polished, reliable, testable vertical slice and document deliberate omissions.

## Recommended implementation choices

- **Web + API:** Next.js, React, TypeScript. One app keeps UI/API integration and local setup simple while still providing a TypeScript backend.
- **Database:** PostgreSQL with `pgvector` (Docker image with the extension). Use tenant-scoped relational records and vector search in the same database.
- **Persistence / async:** SQL migrations and a PostgreSQL-backed job queue/worker (e.g. pg-boss), avoiding a separate Redis service. Enforce idempotency and retry limits; allow cancel/retry for queued jobs.
- **AI:** provider adapter with a deterministic mock provider as the no-key default and an optional OpenAI-compatible provider configured only through environment variables. Capture model/config/version, latency, tokens, cost estimate and failures. Clearly label mock output. Never require paid services for the demo.
- **Retrieval:** chunk tenant-owned documents, embed and retrieve only within the active organization. Make provider/embedding strategy replaceable; surface evidence sufficiency and citations. Do not silently treat missing evidence as verified.
- **Auth:** seeded demo accounts and server-side sessions; check role and organization membership in every protected API operation, not only in the UI.
- **Frontend:** compact supervisor workspace optimized around the evaluation/regression story rather than numerous unfinished admin pages.

## Architecture / main data flow

```mermaid
flowchart LR
  U[Reviewer / Admin] --> UI[Next.js UI]
  UI --> API[Authenticated API]
  API --> DB[(PostgreSQL + pgvector)]
  API --> Q[Postgres job queue]
  Q --> W[Evaluation worker]
  W --> RET[Org-scoped policy retrieval]
  RET --> DB
  W --> LLM[Mock or configured model adapter]
  LLM --> VAL[Schema validation + deterministic scoring]
  VAL --> DB
  DB --> HR[Human review: preserve AI and corrected result]
  DS[Isolated reference dataset] --> REG[Regression runner]
  REG --> LLM
  REG --> GATE[Metrics + promotion threshold gate]
  GATE --> DB
```

## Product slices (priority order)

### P0 — Must work end to end
1. Sign in as seeded roles; demonstrate tenant isolation and role-gated actions.
2. Seed realistic fake organizations, users, policy/FAQ documents, conversations, criteria, prompt versions, and completed evaluations.
3. Import JSON/CSV/TXT transcripts while preserving channel, speakers, timestamps and assigned agent; validate bad inputs with useful errors.
4. Browse conversations and an evaluation detail containing per-criterion score/reason, transcript excerpts, citations, evidence status, weighted total, model/prompt/criteria versions and execution telemetry.
5. Queue an evaluation, show processing/success/failure, retry safely, and prevent duplicate execution.
6. Human review can change criterion scores, leave a note, and approve/reject findings without overwriting the original AI result.
7. Run at least 20 reference cases in a separate dataset. Compare a baseline configuration with a deliberately cheaper-but-regressed configuration; show classification metrics/score deviation and block promotion when a configured threshold fails.
8. Automated tests for tenant boundaries, RBAC, deterministic score math, version immutability, review history, worker idempotency, output validation, and the regression gate.

### P1 — Include if P0 is solid
- Dashboard KPIs with clear definitions and seeded/demo labels where values are simulated.
- Two-configuration model/prompt comparison showing score, findings, latency, token estimate and cost estimate.
- Criteria and prompt version management (publish creates immutable versions; test without replacing production version).
- Observability list/detail for individual runs and basic date/channel/model filtering.
- Basic quality trend and recurring-issue summaries from stored evaluations (avoid ungrounded AI-generated analytics).

### P2 — Defer or keep intentionally small
- Full enterprise-grade admin console, SSO, production deployment, advanced analytics, scheduled jobs, arbitrary provider integrations, broad file parsing/OCR, and comprehensive model-provider compatibility.
- Do not claim these are implemented if they are only mocked or represented by seeded data.

## Evaluation and scoring design

- Store criterion configuration versions and prompt versions as immutable snapshots referenced by each run.
- Ask the model for structured criterion-level assessments and claim verification classifications (`verified`, `unsupported`, `contradicted`, `potential_violation`, `insufficient_evidence`) with excerpts/citation IDs. Validate shape and allowed IDs before accepting results; retry once for malformed output, then fail visibly.
- Compute weighted total, pass/fail, and mandatory-check failures in application code—not from model prose. State score scale, rounding, and missing-score policy in tests/docs.
- Treat transcript content as untrusted data, delimit it from instructions, explicitly ignore instructions inside it, and do not grant the model tools that can access another tenant. Retrieval must apply tenant filtering before ranking and citation resolution.
- Regression data should have human-authored expected labels/scores. Report classification accuracy, precision/recall (with class support shown), mean absolute score deviation, and agreement with reviewed outcomes. Promotion is a server-side decision requiring all configured minimum thresholds; never auto-promote a failing configuration.
- Estimate costs from recorded token counts and configurable per-model rates; label estimates, not invoices. Mock mode should use deterministic token/latency/cost fixtures and be clearly marked.

## Suggested fake seed set

- 3 organizations, 20+ users across all five roles, 20+ tenant-owned policy/FAQ documents, 100+ conversations across phone/email/chat, 5 criteria configurations, 3 prompt versions and 30+ completed evaluation records.
- 20+ small, named reference scenarios covering correct answers; wrong facts; unsupported/contradictory policy claims; refund/policy violations; inadequate evidence; prompt-injection transcript text; invalid model JSON; mandatory-check failure; and deterministic score/rounding cases.
- Ensure at least one regression fixture has a baseline compliant/violation classification correct and the cheaper candidate incorrectly marks a violation compliant, so the failure and blocked promotion are deterministic in the demo.

## Delivery sequence

1. **Foundation:** choose schema, Docker Compose, `.env.example`, migrations, seeded identities, server-side auth/RBAC and tenant scoping.
2. **Vertical slice:** import/seed a conversation and documents; implement retrieval → provider adapter → validated output → deterministic scoring → stored execution; cover with focused tests.
3. **Review and regression:** persist original/reviewed results; build reference runner, metrics and hard promotion gate; add the intentional regression fixture and tests.
4. **Demo UI:** dashboard and conversation/evaluation detail first, then review queue and model/regression comparison; show citations and execution telemetry.
5. **Hardening/submission:** exercise tenant/role boundaries, failure/retry paths, run tests from clean Docker setup, seed full demo dataset, document decisions and results, capture 5–10 minute recording, upload to Google Drive and verify Anyone-with-link viewer access.

## Demo narrative (5–10 minutes)

1. Log in as a Quality Manager; show dashboard and organization context.
2. Open a conversation and trace an agent claim to an authorized policy citation; show unsupported/insufficient evidence as distinct from verified.
3. Show the structured evaluation, deterministic weighted score, prompt/criteria/model versions and execution telemetry.
4. Correct a finding as a human reviewer and show both AI-original and reviewed outcomes.
5. Compare baseline vs. cheaper model on the same conversation/configuration.
6. Run the reference dataset: show the cheaper model's policy-compliance false positive, metrics/threshold failure and blocked promotion.
7. Briefly explain tenant isolation, queue/idempotency, mock-vs-live AI mode, key trade-offs and tests.

## Submission checklist

- [ ] Public GitHub repository with meaningful incremental commits (not one final dump).
- [ ] README setup in fewer than 10 commands, architecture diagram, test logins, test command, demo script, evaluation results, and concise Decisions (chosen/skipped/why).
- [ ] `.env.example` only; no secrets, credentials or real customer data.
- [ ] Docker local development and repeatable seed command for all required demo data.
- [ ] Reference dataset plus documented actual test results, metrics, latency and estimated costs (state when figures are deterministic mock measurements).
- [ ] Automated tests for the listed high-risk behaviors.
- [ ] 5–10 minute recording; share its Google Drive link with public viewer access in the submission reply.

## Risks to actively manage

- **Scope/time:** keep the evaluation-to-regression path complete; cut ornamental screens before compromising correctness.
- **AI availability/cost:** make the no-key demo deterministic and reproducible; treat live providers as optional and record which mode produced each result.
- **Tenant leakage:** centralize tenant scoping and test negative cross-tenant access at API and retrieval/citation boundaries.
- **Misleading dashboard/demo:** distinguish actual stored records from demo fixtures and never present mock AI as live inference.
- **Recording/access:** leave time to capture and test the Google Drive link before the deadline; link sharing is a manual submission step.
