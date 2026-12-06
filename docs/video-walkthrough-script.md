# Aster: simple video walkthrough script

**Target:** about 6–7 minutes. This covers the assignment’s requested demo topics: application, evaluation flow, source verification, comparison, regression testing, architecture, and engineering decisions.

**Use:** `arjun.mehta@demo.aster.test` (Organization Admin) with password `aster-demo`. This role can reach the admin, review, and model-lab pages in one walkthrough. All data is synthetic.

**Important honesty note:** the default is deterministic mock mode. Do not describe the fixture results as a live AI benchmark. The code also documents limits: lightweight hashed-vector plus keyword retrieval, a single-process background worker, and no production deployment.

## Before you record

- Pull the latest branch and rebuild Docker if you use `localhost:3000`.
- Confirm the login works, and check that “Unsupported health claim” appears in Model lab → Model comparison.
- Maximize the browser and test your microphone. Keep text readable. Close personal tabs and notifications.
- If you want to show a fresh import, use the safe sample files in `docs/test-fixtures/`; the 7-minute version below does not require importing anything during recording.

## Read-aloud script

### 0:00–0:30 — What the project does

**Show:** Sign in and open the dashboard.

**Say:**

“Hi, I’m showing Aster, a support quality and compliance platform. It checks customer-support conversations against an organization’s policies, explains possible problems, and lets a human review the results. All people, organizations, conversations, and policies here are synthetic. The default AI mode is a repeatable mock, not a live model.”

### 0:30–0:55 — Dashboard

**Show:** The overview cards and, if available, the notification bell.

**Say:**

“The dashboard summarizes conversations, quality scores, reviews waiting, policy findings, and model usage. The cost, token, latency, accuracy, and trend figures are demo estimates or seeded values. A tenant means one organization’s workspace; users only see organizations their role allows.”

### 0:55–1:40 — Conversation

**Show:** Conversations → open “Unsupported health claim.” Point to the channel, agent, timestamps, and transcript.

**Say:**

“Conversations can be imported from JSON, CSV, or TXT. The import keeps the speaker, time, channel, and agent. This seeded example contains an agent making a medical cure promise. Transcript text is treated as untrusted input, so instructions inside a customer message should not change the evaluator’s rules.”

### 1:40–2:30 — Evaluation and source verification

**Show:** Open the evaluation. Point to a criterion, finding, explanation, citation, and overall score.

**Say:**

“The evaluator checks separate criteria and explains its findings. It looks up relevant approved policy text for evidence—this is retrieval-augmented generation, or RAG. In this demo, retrieval uses keyword matching plus a lightweight hashed-vector method, not a production embedding service. The output shows a potential violation and the supporting policy source. The application validates the structured result and calculates the weighted score itself; mandatory criteria can fail independently.”

### 2:30–3:05 — Human review

**Show:** Review queue → open an item, adjust a score or finding, add a note, then approve or reject.

**Say:**

“A reviewer can correct the result and record a reason. The original AI result is kept separately from the human decision, which preserves an audit trail.”

### 3:05–3:55 — Model comparison

**Show:** Model lab → Model comparison. Choose “Unsupported health claim” and run both configurations.

**Say:**

“This runs two configurations on the same conversation. The cheaper candidate is faster in the fixture, but it incorrectly marks the prohibited claim as compliant. These are repeatable mock measurements, not a claim about real model performance.”

### 3:55–4:50 — Regression gate

**Show:** Regression testing. Show expected and actual findings, run the economy candidate, then show the blocked promotion.

**Say:**

“Reference cases have human-authored expected outcomes and are separate from ordinary evaluations. The test calculates accuracy, precision, recall, and score deviation. Because this candidate misses a policy violation, it fails the configured quality threshold. The server blocks promotion, so the decision does not depend only on the UI.”

### 4:50–5:40 — Policies, settings, jobs, and reports

**Show:** Briefly show Knowledge base, Settings versions, the Overview job panel, and one Analytics filter or export.

**Say:**

“Policies belong to an organization. Administrators can version criteria and prompts, then test or publish them. Evaluations run as background jobs with retry and cancellation controls. Analytics includes quality, complaints, compliance, review disagreement, and estimated costs. The demo worker runs as a single process; it is not a distributed production queue.”

### 5:40–6:35 — Architecture and decisions

**Show:** README architecture diagram, then the test log or terminal output.

**Say:**

“The flow is: import a conversation, retrieve that organization’s policy evidence, validate an evaluation, calculate its score, allow human review, and test configuration changes against reference cases. We chose React and TypeScript with a Node and Express API, PostgreSQL with pgvector support, and a mock default so the demo needs no paid AI service. We prioritized tenant isolation, explainable results, and deterministic scoring. Production-grade embeddings, distributed workers, external observability, MCP, and deployment automation are not included.”

### 6:35–6:50 — Close

**Show:** `docs/test-log.md` or terminal output from `npm test` showing 20 passing tests.

**Say:**

“The project includes 20 automated tests and 24 documented synthetic reference cases. The tests cover permissions, imports, scoring, citations, review preservation, job behavior, and regression gates. Thank you.”

## Plain-language reminders for questions

- **Tenant isolation:** one organization must not read another organization’s conversations or policy documents.
- **RAG:** retrieve approved policy passages and use them as evidence; it is not model training.
- **Deterministic weighted score:** code applies the configured weights, so the total is reproducible and not free-form model prose.
- **Reference dataset:** a separate set of examples with expected findings/scores used to test a candidate.
- **Regression gate:** block a cheaper or newer configuration if it falls below required quality thresholds.
- **Main limitation:** the displayed comparison and quality measurements are synthetic mock fixtures. The optional live provider is separate and not represented by those results.

## Speaking and sharing

The requirement is a 5–10 minute screen recording; it does not explicitly say you must speak. Speaking is recommended so the reviewer hears your reasoning. If you prefer not to narrate, use clear captions or on-screen notes that cover the same points.

After recording, upload to Google Drive, set General access to **Anyone with the link — Viewer**, and test the link in a signed-out/private browser window. Submit the viewer link, not an editor link.
