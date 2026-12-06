# Aster — AI Support Quality & Compliance

A synthetic-data, multi-tenant quality assurance workspace for customer-support conversations. It demonstrates tenant-scoped policy retrieval, explainable structured evaluations, deterministic weighted scoring, human review, execution telemetry and a reference-set regression gate. **All seeded people, organizations, conversations and policies are fictional.**

## Run locally (Docker)

Requirements: Docker Compose v2 and a modern browser.

```sh
cp .env.example .env
# Edit only if enabling the optional live provider; mock mode is the default.
docker compose up --build -d
```

Open `http://localhost:3000`. Setup is two shell commands; the app migrates PostgreSQL and seeds the demo data on first startup. The first boot needs access to Docker Hub for the PostgreSQL pgvector image and npm registry for the app image build. To reset the demo database, run `docker compose down -v` then repeat the `up` command.

### Run without Docker (ephemeral in-memory demo)

```sh
npm ci
npm run dev
```

Open `http://localhost:5173`. In this mode changes are process-local; use Docker Compose for PostgreSQL persistence. For commands/tests:

```sh
npm test
npm run build
npm run seed
```

`npm run seed` writes reproducible results to `docs/evaluation-results.*`; with `DATABASE_URL` set it also migrates and seeds PostgreSQL.

## Demo accounts

Every seeded login uses the synthetic password **`aster-demo`**. Choose a role/account on the sign-in screen.

| Role | Email | Organization |
|---|---|---|
| Super Admin | `maya.chen@demo.aster.test` | Cross-organization |
| Organization Admin | `arjun.mehta@demo.aster.test` | Northstar Goods |
| Quality Manager | `priya.nair@demo.aster.test` | Northstar Goods |
| Reviewer | `dev.patel@demo.aster.test` | Northstar Goods |
| Support Agent | `riya.kapoor@demo.aster.test` | Northstar Goods |

The demo credentials are fixtures, not production-ready passwords. The session cookie is HttpOnly/SameSite and the API rechecks role and organization membership per request.

## Explore the important flow

1. Sign in as Priya Nair (Quality Manager); open **Conversations** and inspect a transcript, its channel, assigned agent and timestamps.
2. Open an evaluation detail and trace criterion scores, evidence status, tenant-scoped policy citations, execution metadata, model and prompt/criteria versions.
3. In **Review queue**, change a human score/finding, add a reason, approve or reject; the AI result remains available as the original.
4. In **Model lab → Model comparison**, select “Unsupported health claim” and compare the two fixtures. The lower-cost candidate incorrectly marks a prohibited medical claim as compliant.
5. Open **Regression testing**, inspect expected-vs-actual case results and per-case latency/cost. Run the cost-saver candidate. The API blocks promotion when classification thresholds or score deviation fail (HTTP 409).
6. In **Knowledge base**, add a fake policy; in **Settings**, create/publish criteria and prompt versions. In **Overview**, queue an evaluation and inspect retry/cancel controls for worker jobs.

Use the synthetic sample files in [`docs/test-fixtures/`](docs/test-fixtures/README.md) to exercise import and evaluation. Supporting references: [`docs/model-comparison.md`](docs/model-comparison.md), [`docs/evaluation-results.md`](docs/evaluation-results.md), and [`docs/architecture.md`](docs/architecture.md).

## Demo recording

[Watch the Aster walkthrough](https://drive.google.com/file/d/1gEhQJo1XR1W00E06Qm_rwGGdfdDit5Ms/view?usp=drivesdk) (8 minutes 24 seconds). The ending includes an **Architecture & technical decisions** summary card. The video uses synthetic data and deterministic mock evaluation results.

## Architecture

```mermaid
flowchart LR
  A[JSON / CSV / TXT conversations] --> B[React + TypeScript workspace]
  B --> C[Express API · cookie auth · RBAC]
  C --> D[(PostgreSQL + pgvector)]
  C --> E[PostgreSQL evaluation jobs]
  E --> F[Async evaluation worker]
  F --> G[Tenant-filtered policy retrieval]
  G --> D
  F --> H[Mock or optional OpenAI-compatible provider]
  H --> I[Structured output + citation validation]
  I --> J[Deterministic scoring + mandatory checks]
  J --> K[Human review · preserve AI original]
  L[Separate reference datasets] --> M[Regression metrics + promotion gate]
  H --> M
  M -->|threshold fail| N[Promotion blocked]
```

Full trust boundaries and persistence notes are in [`docs/architecture.md`](docs/architecture.md); the latest automated run is recorded in [`docs/test-log.md`](docs/test-log.md), with a requirement-by-requirement checklist in [`docs/requirements-traceability.md`](docs/requirements-traceability.md).

## Decisions

- **One TypeScript stack:** React/Vite plus Express keeps the assignment easy to run and understand while meeting the React/TypeScript and Node.js options. Docker packages the app and PostgreSQL with pgvector.
- **No paid inference required:** deterministic mock mode is the default and is labeled as demo output. An optional OpenAI-compatible adapter is enabled only by environment variables; provider latency, returned token counts and configurable per-1K token cost are recorded. Mock costs/latencies are fixtures, not bills.
- **Tenant-safe retrieval first:** document search and citation validation are organization-filtered before ranking. The offline fallback uses a small hashed vector plus lexical overlap, not a learned embedding model; a real embedding provider should replace it for production-quality semantic retrieval.
- **Deterministic scores:** the model returns criterion assessments; server code calculates weighted totals and mandatory-check failures. References are independent of production evaluations, and the promotion endpoint—not the browser—enforces thresholds.
- **Practical async scope:** the Docker demo runs a single-process worker and periodically persists state to relational PostgreSQL tables. Startup recovers interrupted processing jobs as retryable failures. For multi-instance production, move job claiming and sessions to a fully durable queue/session service (pg-boss or `FOR UPDATE SKIP LOCKED`).
- **Deliberately skipped:** SSO, OCR/media transcription, external provider credentials, production deployment, scheduled regressions and a multi-replica queue. No secret or real customer data is required or committed.

## Reference regression result

The `mock-quality-v2` baseline passes the seeded tenant-specific reference sets. The cheaper `mock-economy-v1` fixture lowers latency and cost but flips a policy-violation finding to `verified`; recall falls below the 95% threshold and the score deviation also fails for the Northstar fixture. Promotion is blocked server-side. Full metrics and all 24 cases (including per-case latency, tokens and estimated cost) are in [`docs/evaluation-results.md`](docs/evaluation-results.md) and JSON. These are **deterministic synthetic/mock results**, not live model benchmarks.

## Tests

Run `npm test` (Node's built-in test runner). The suite currently has 20 passing tests covering API-level tenant isolation and RBAC, notification-feed scope, JSON/CSV/TXT fixture imports and malformed-file rejection, deterministic weighted scoring and mandatory checks, immutable prompt/criteria versions, prompt sandbox isolation, reviewer corrections without overwriting originals, reference dataset tenant guards, background queue deduplication, retry/cancel rules, schema/citation validation and regression promotion refusal. The CI workflow runs tests and a production build.

## Optional live provider

1. Set `MODEL_PROVIDER=openai` and `OPENAI_MODEL` in `.env`.
2. Set `OPENAI_API_KEY` locally (never commit it); optionally set `OPENAI_BASE_URL` for an OpenAI-compatible endpoint and `MODEL_COST_PER_1K_USD` for a cost estimate.
3. Restart the app. Requests time out at 12 seconds, retry one 429/5xx response, validate schema/IDs and fail visibly after invalid output. The free deterministic demo remains available by setting `MODEL_PROVIDER=mock`.

## Verification notes

The repository includes an architecture diagram, seed data, synthetic evaluation scenarios/results, and automated tests. The public demo recording is linked above. Mock measurements are reproducible fixtures, not live-model benchmarks.
