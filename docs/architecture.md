# Architecture

```mermaid
flowchart LR
  subgraph Tenant[Organization boundary]
    UI[React + TypeScript workspace] --> API[Express API · cookie session + RBAC]
    API --> INGEST[JSON / CSV / TXT ingestion]
    INGEST --> CONV[(PostgreSQL conversations)]
    API --> KB[Policy / FAQ ingestion]
    KB --> DOC[(PostgreSQL + pgvector<br/>tenant-keyed documents)]
    API --> JOBS[(evaluation_jobs)]
    JOBS --> WORKER[Async evaluation worker]
    WORKER --> RETRIEVE[Tenant-filtered hybrid retrieval<br/>hashed vector + lexical match]
    RETRIEVE --> DOC
    WORKER --> PROMPT[Immutable prompt + criteria versions]
    PROMPT --> MODEL[Mock provider or OpenAI-compatible adapter]
    MODEL --> VALIDATE[Zod structured-output validation<br/>citation allowlist + retries/timeouts]
    VALIDATE --> SCORE[Deterministic weighted score<br/>mandatory-check gate]
    SCORE --> EVAL[(Evaluations + execution telemetry)]
    EVAL --> HUMAN[Human review workflow<br/>AI original + human result]
  end
  REF[Independent reference datasets] --> REG[Regression runner]
  PROMPT --> REG
  REG --> METRICS[Accuracy · precision · recall<br/>score MAE · human agreement]
  METRICS --> GATE{All thresholds pass?}
  GATE -->|No| BLOCK[Promotion blocked]
  GATE -->|Yes| PROMOTE[Promotion may be requested]
  REG --> RUNS[(Tenant-scoped regression_runs)]
```

## Trust boundaries and processing stages

1. The session resolves to a seeded user and role. Organization membership is verified on every tenant-scoped API route. The Super Admin is the only cross-organization role. Support Agents only see conversations assigned to their own account.
2. Ingestion validates bounded text files and required transcript metadata. Speaker, role, timestamp, channel and assigned agent are retained. Seeded content is synthetic.
3. Policy evidence is filtered to the active organization **before** similarity ranking and citation resolution. The offline demo uses a reproducible 128-dimensional hashing-vector representation with lexical overlap; it is not a learned embedding. The PostgreSQL schema stores vectors with pgvector. This replaceable fallback avoids a paid embedding service; its semantic quality is intentionally limited.
4. The evaluation worker passes the transcript as untrusted input and provides only tenant-approved evidence. The live optional OpenAI-compatible adapter asks for structured JSON, times out after 12 seconds, retries one 429/5xx response, and fails closed for invalid JSON, scores, criterion IDs or citation IDs. Mock mode is deterministic and requires no key.
5. Application code computes weighted scores and mandatory-check failures. Human review creates a separate reviewed result and score; the AI result remains in the same historical record.
6. Reference datasets and their expected labels are separate from production evaluations. Candidate runs are tenant-filtered. The promotion endpoint checks metrics on the server and returns HTTP 409 for failed runs.

## Persistence / demo-mode boundary

`docker compose up` starts PostgreSQL (pgvector) and the app. At startup, the app creates the schema and seeds the full fake dataset if the database is empty. Application records are saved into normalized PostgreSQL tables; the prototype currently keeps a process-local working state and periodically upserts it to PostgreSQL. The background worker is single-process and idempotent for the single-app Docker deployment; this is a practical assignment implementation, not a multi-replica distributed queue. Jobs left in `processing` at restart are marked failed/retryable. For multi-instance production, replace this worker with a durable queue-claim transaction (`FOR UPDATE SKIP LOCKED`/pg-boss) and put sessions in a durable session store.
