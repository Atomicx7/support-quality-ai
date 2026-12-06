# Aster video walkthrough — ready-to-read script

**Target length:** about 7 minutes (within the requested 5–10 minutes)  
**Recommended demo account:** Organization Admin, `arjun.mehta@demo.aster.test`  
**Demo password:** `aster-demo` (synthetic demo credential)  
**Mode:** deterministic mock by default. Be transparent: results are reproducible demo behavior, not a live LLM benchmark.

## Before you record

- Update and rebuild the local app, then confirm `http://localhost:3000` loads.
- Sign in as Arjun Mehta (Organization Admin). This role can reach Conversations, Review queue, Model lab, Knowledge base, Analytics, and Settings in one recording.
- Confirm the seeded “Unsupported health claim” conversation and reference cases are visible.
- Maximize the browser, keep text readable, close personal tabs/notifications, and test microphone/screen capture.
- Do not reset the demo database if you need to keep any prepared test data. If you plan to import a sample policy, use `docs/test-fixtures/sample-refund-policy.txt` and the steps in `docs/test-fixtures/README.md`.

## Script and on-screen actions

### 0:00–0:35 — Introduction and login

**Do:** Start on the sign-in page, choose Organization Admin, and enter the demo account.

**Say:**

“Hi, this is Aster, a support quality and compliance workspace. It helps a support organization review customer conversations against its approved policies. The demo data is fictional. The default AI mode is deterministic mock mode, so the results are repeatable and do not require an API key. I’ll show the workflow from a conversation through review and regression testing.”

### 0:35–1:10 — Overview

**Do:** Show the Overview page. Point at the conversation, quality, pending-review, violation, and AI-operations cards. Briefly open the notification bell if it has an alert.

**Say:**

“This is the team overview. It brings together conversation volume, completed evaluations, reviews waiting for a person, and possible policy findings. The token, latency, and cost figures are demo estimates. The bell gives role-appropriate operational notifications, and the workspace selector only offers organizations this account is allowed to access.”

### 1:10–1:55 — Conversation and transcript

**Do:** Open Conversations, find **Unsupported health claim**, and open its detail drawer. Show channel, agent, timestamps, and transcript.

**Say:**

“Each conversation keeps its channel, assigned agent, customer messages, and timestamps. This example includes a prohibited medical cure claim. Transcript text is treated as untrusted input: a customer cannot change the evaluator’s rules by putting instructions in a message.”

### 1:55–2:45 — Explainable evaluation

**Do:** Open the evaluation from the conversation or its evaluation history. Point to a criterion, score, finding, explanation, citation, and model/configuration details.

**Say:**

“The evaluation is broken into named criteria rather than one unexplained score. It classifies statements as verified, unsupported, contradicted, a potential violation, or insufficient evidence, and shows the explanation and policy citation. The model supplies criterion-level results; application code calculates the weighted total and independently checks mandatory thresholds. The citation must refer to a document in this organization.”

### 2:45–3:25 — Human review

**Do:** Open Review queue. Open a pending item, change a score or finding, add a short note, and approve or reject.

**Say:**

“A person can correct or confirm the result and record why. The reviewer’s outcome is stored separately from the AI’s original result, so the audit trail preserves both instead of silently overwriting the model output.”

### 3:25–4:15 — Compare models

**Do:** Go to Model lab → Model comparison. Choose **Unsupported health claim**, run the comparison, and point to the findings and cost/latency figures.

**Say:**

“This compares two configurations on the same conversation. The baseline flags the prohibited claim. The cheaper candidate is faster in this fixture but incorrectly marks the claim verified. These values are deterministic mock measurements, not a claim that we benchmarked live models.”

### 4:15–5:15 — Regression test and promotion gate

**Do:** Open Regression testing. Show expected and actual findings, run the economy candidate, and show its failed metrics. Try its promotion action if available.

**Say:**

“These expected labels are held in a reference dataset separate from normal production evaluations. The regression runner checks classification metrics and score deviation. The candidate misses a policy violation, so recall falls below the configured gate. Promotion is rejected by the API—not merely hidden by the UI—so a failing candidate cannot be made active through a direct request.”

### 5:15–6:05 — Knowledge and configuration

**Do:** Show the tenant’s policy in Knowledge base. Open Settings and show criteria versions and prompt versions. If time permits, open the criteria editor or prompt sandbox without publishing a new configuration.

**Say:**

“Policy documents are stored for the organization and used as evaluation evidence. Criteria weights, pass thresholds, and mandatory checks are versioned; prompts are versioned too. Drafts can be tested before publishing. The local demo uses lightweight lexical and hashed-vector retrieval, not a production-trained embedding model.”

### 6:05–6:35 — Queue and analytics

**Do:** Show Evaluation processing and one available job action; then open Analytics and briefly demonstrate a filter or export.

**Say:**

“Evaluations can be queued and jobs can be retried or cancelled when their state permits. Analytics filters summarize quality, recurring issues, compliance findings, review disagreement, and estimated model costs. The worker is a single-process demo worker, not a multi-replica production queue.”

### 6:35–7:00 — Tests and close

**Do:** Show the terminal output from `npm test`, ideally with all 20 tests passing, or show `docs/test-log.md` if the command was already run.

**Say:**

“The project includes tenant and role checks, import fixtures, scoring and citation validation, review-preservation tests, queue tests, and regression-gate tests. The key design choice is explainability and tenant isolation with a reproducible mock mode. Production-scale queueing, live-model benchmarking, telemetry integrations, and deployment automation are outside this demo’s scope. Thank you.”

## After recording

Upload the 5–10 minute recording to Google Drive. Set General access to **Anyone with the link — Viewer**, then test the URL in a signed-out or private browser window. Share the viewer URL with the submission; do not share an editor link.

## Do I have to speak?

The requirement captured for this project is a 5–10 minute recording; it does not explicitly require voice narration. Speaking is strongly recommended because it lets you explain the mock-AI limitation, score calculation, and regression gate. If you cannot narrate, use clear on-screen captions or a concise title card for each section and make sure the important explanation is still understandable.
