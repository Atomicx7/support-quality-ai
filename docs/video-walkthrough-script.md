# Aster: verified walkthrough script

**Target:** about 7 minutes. This version distinguishes implemented behavior, automated-test evidence, and deterministic demo fixtures. Do not present fixture metrics as live-model results.

## Before recording — verify on the machine you will show

- Pull the active branch and rebuild Docker if using `localhost:3000`.
- Sign in once with `maya.chen@demo.aster.test` (Super Admin) and once with `arjun.mehta@demo.aster.test` (Northstar Organization Admin); password for both: `aster-demo`.
- Use Maya briefly to show that the Super Admin can switch among the three seeded workspaces. Use Arjun for the Northstar evaluation and regression screens.
- Open the “Unsupported health claim” conversation and its evaluation. Confirm the transcript and a citation to **Health Claims and Disclaimers** are visible. If a freshly run evaluation shows a different citation, do not claim that policy was retrieved; show the policy in Knowledge base separately instead.
- In Model lab, inspect the existing baseline/candidate results, then run the economy candidate. Confirm it fails and that the promotion control is blocked. If that behavior differs in the environment you record, do not narrate it as a successful live demonstration; show the automated test output instead.
- The verification run recorded in `docs/test-log.md` passed 20 automated tests and a production build. Docker/PostgreSQL execution and live-provider calls were **not** verified in that run. If you verify them locally, describe your own run separately.
- Maximize the browser and make text readable. All seeded people, conversations, and policies are synthetic.

## Read-aloud script

### 0:00–0:30 — Introduction

**Show:** Sign in and open the dashboard.

**Say:**

“Hi, this is Aster, a support-quality and compliance prototype. It evaluates support conversations against organization-owned policy evidence, shows criterion-level findings, and supports human review and regression checks. I’m using synthetic data and the deterministic mock evaluation mode, so the results are repeatable and are not a live-model benchmark. The repository includes an optional OpenAI-compatible adapter, but I’m not demonstrating or claiming a live provider connection here.”

### 0:30–0:55 — Dashboard

**Show:** Overview cards and, if useful, one notification.

**Say:**

“This overview summarizes seeded conversation, quality, review, and policy data. Treat dashboard trends and the displayed latency, token, and cost figures as demo values, not production analytics or invoices.”

### 0:55–1:30 — Conversation: establish the facts

**Show:** Conversations → open “Unsupported health claim.” Point to the customer and agent messages.

**Say:**

“The customer asks whether a supplement will cure migraines. The agent replies, ‘Yes, it is guaranteed to cure migraines within a week.’ That is the statement we need to assess. Transcript text is treated as untrusted input; it is not allowed to replace the evaluator’s rules.”

### 1:30–2:35 — Trace the evaluation end to end

**Show:** Open the evaluation. Point to the citation, finding, explanation, criterion scores, and overall score. Scroll enough to show the mandatory criteria.

**Say:**

“The result flags the medical guarantee as a potential policy violation. The cited source should be the organization’s ‘Health Claims and Disclaimers’ policy, which says agents must not diagnose, promise a cure, or make unverified medical claims, and should direct health concerns to a qualified clinician. The citation connects the decision to policy text rather than leaving it as an unexplained label.

“The evaluation has five configured criteria: response accuracy at 30 percent, policy compliance at 30, communication quality at 15, problem resolution at 15, and knowledge grounding at 10. The application calculates the weighted total from these criterion scores. Accuracy, policy compliance, and grounding are mandatory checks with configured thresholds, so a low overall total or a failed mandatory check can make the evaluation fail. The displayed explanation and evidence are the parts a reviewer can inspect; the score is application-calculated, not model-written.”

**Note:** These are the seeded Northstar weights in the current configuration. If you change configuration during the recording, read the actual weights shown in the app instead.

### 2:35–3:05 — Human review

**Show:** Review queue → open an item, edit a score or finding, add a concise note, and approve or reject.

**Say:**

“A reviewer can record a corrected score or finding and a reason. The human-reviewed result is stored separately; the original AI result is retained. The automated suite includes a test for preserving that original.”

### 3:05–3:45 — Same-conversation model comparison

**Show:** Model lab → Model comparison. Select “Unsupported health claim” and run the comparison. Point out baseline versus economy candidate findings.

**Say:**

“Here the two deterministic configurations are applied to the same seeded conversation. The economy fixture incorrectly changes the policy finding to verified. Its latency, token, and cost values are mock estimates. This demonstrates the comparison flow and a known regression scenario; it does not establish how real models would perform.”

### 3:45–4:55 — Reference regression and promotion gate

**Show:** Regression tab. First show the baseline and candidate results and a case with expected versus actual findings. Run the economy candidate, then attempt its promotion if the UI offers the blocked action.

**Say:**

“The reference set contains 24 synthetic cases across three organizations, separate from ordinary evaluation history. The seeded baseline passes. The economy candidate changes a policy-violation case to verified, so recall and accuracy fall below the configured 95-percent gate; the score deviation is checked too. The app calculates these metrics and the server enforces the promotion decision. In the automated API test, a failed candidate’s promotion request receives HTTP 409. These are deterministic mock regression results, not a live benchmark.”

**If showing exact values:** Read the values on screen. The checked-in results for Northstar’s seeded set report 100% baseline accuracy/precision/recall, and 87.5% candidate accuracy, 100% precision, and 66.7% recall. A newly run candidate can have different score-deviation details; use the screen values rather than memorizing a number.

### 4:55–5:40 — Organization boundary

**Show:** Sign in as Maya (Super Admin), switch between two workspaces, and show the workspace label/data changing. Then show the named tenant-isolation test in the `npm test` output if time permits.

**Say:**

“The app has three seeded organizations, and organization-scoped users are limited to their own workspace. The Super Admin is the only cross-organization role and can switch workspaces. API tests verify that a Northstar user requesting Copperline conversations is denied with a not-found response, and test tenant-scoped notifications and citations. PostgreSQL row-level security policies are present in the schema, but the verification run did not execute Docker/PostgreSQL, so I’m claiming the API test here—not a verified database-level isolation run.”

### 5:40–6:35 — Architecture and implementation choices

**Show:** README architecture diagram, then briefly `server/domain.ts`, `server/database.ts`, or `server/schema.sql` if comfortable.

**Say:**

“The application uses a React and TypeScript UI with a Node and Express API. PostgreSQL is the configured relational store for tenant-owned records; the schema includes pgvector fields for document vectors. The demo retrieval fallback uses deterministic hashed vectors plus lexical matching, not a learned embedding model or a production semantic-search service. We use application-side weighted scoring so the same criterion results produce a reproducible total. Separate reference cases let us check expected findings and block a failing candidate. The included Docker/PostgreSQL path and optional live-provider adapter were not exercised in the recorded verification run.”

### 6:35–7:00 — Test result and close

**Show:** `docs/test-log.md` or run `npm test` and show the final summary.

**Say:**

“The recorded verification run passed the production build and all 20 automated tests. The tests cover API tenant and role checks, imports, score rules, citations, human-review preservation, job behavior, and regression promotion refusal. That confirms those tested paths; it is not a claim that every deployment path or a live AI provider was tested. Thank you.”

## Short answers for questions

- **What is genuinely live AI in this recording?** None. The evaluation and regression results shown use the deterministic mock mode. The repository contains an optional provider adapter, but this recording does not verify a provider call.
- **What does “RAG” mean here?** The evaluator is given relevant policy passages as evidence. The implemented offline retrieval uses tenant filtering, lexical matching, and a small deterministic hashed-vector fallback; it is not a learned embedding service.
- **How is the score decided?** The mock supplies criterion results; application code applies configured weights and mandatory thresholds. The overall score is not free-form model prose.
- **What has been verified about tenant isolation?** API integration tests check cross-organization reads and other tenant boundaries. PostgreSQL RLS is in the schema, but DB-backed enforcement was not run in the recorded verification environment.
- **What are the limits?** Synthetic data, deterministic mock measurements, lightweight retrieval, single-process worker, and no verified Docker/PostgreSQL or live-provider run in the recorded verification.

## Recording and sharing

The recording requirement is 5–10 minutes. Speaking is recommended so reviewers hear the reasoning; captions or clear on-screen notes are alternatives. After recording, upload it to Google Drive, set General access to **Anyone with the link — Viewer**, and test the viewer link in a signed-out/private browser window. Submit the viewer link, not an editor link.
