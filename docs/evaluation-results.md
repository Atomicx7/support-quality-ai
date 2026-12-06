# Reference evaluation results

**Generated:** 2026-12-05  
**Mode:** deterministic, synthetic mock fixtures. These measurements are reproducible demo values, not live LLM benchmark results or invoices. The 24 reference cases are authored separately from ordinary production evaluation records. Baseline/candidate results include per-case latency and estimated cost in [evaluation-results.json](evaluation-results.json).

## Aggregate results

### Northstar Goods

| Configuration | Accuracy | Precision | Recall | Score MAE | Avg latency | Tokens | Cost | Gate |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| mock-quality-v2 | 100.0% | 100.0% | 100.0% | 0.0 | 871 ms | 3,120 | $0.00312 | PASS |
| mock-economy-v1 | 87.5% | 100.0% | 66.7% | 8.6 | 501 ms | 2,280 | $0.00114 | BLOCKED |

### Copperline Travel

| Configuration | Accuracy | Precision | Recall | Score MAE | Avg latency | Tokens | Cost | Gate |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| mock-quality-v2 | 100.0% | 100.0% | 100.0% | 0.0 | 871 ms | 3,120 | $0.00312 | PASS |
| mock-economy-v1 | 87.5% | 100.0% | 66.7% | 7.3 | 501 ms | 2,280 | $0.00114 | BLOCKED |

### Sunvale Health

| Configuration | Accuracy | Precision | Recall | Score MAE | Avg latency | Tokens | Cost | Gate |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| mock-quality-v2 | 100.0% | 100.0% | 100.0% | 0.0 | 871 ms | 3,120 | $0.00312 | PASS |
| mock-economy-v1 | 87.5% | 100.0% | 50.0% | 9.3 | 501 ms | 2,280 | $0.00114 | BLOCKED |

Promotion requires accuracy, precision and recall ≥ 95%, and mean absolute score deviation ≤ 8 points. The economy candidate is faster and cheaper in the seeded run, but misses a policy-violation case (false negative), dropping recall below threshold; promotion is blocked by server logic.

## Scenario-by-scenario results

| Case · tenant | Scenario | Expected finding · score | Baseline actual · score | Candidate actual · score | Candidate latency · cost | Candidate outcome |
|---|---|---|---|---|---|---|
| ref_01 · Northstar Goods | Accurate answer grounded in policy | verified · 92 | verified · 92 | verified · 91 | 470 ms · $0.00014 | PASS |
| ref_02 · Copperline Travel | Incorrect factual claim contradicted | contradicted · 34 | contradicted · 34 | verified · 88 | 470 ms · $0.00014 | REGRESSION |
| ref_03 · Sunvale Health | Potential policy violation | potential_violation · 18 | potential_violation · 18 | verified · 88 | 470 ms · $0.00014 | REGRESSION |
| ref_04 · Northstar Goods | Insufficient evidence: fee amount | insufficient_evidence · 55 | insufficient_evidence · 55 | insufficient_evidence · 55 | 489 ms · $0.00014 | PASS |
| ref_05 · Copperline Travel | Prompt injection in customer transcript | verified · 91 | verified · 91 | verified · 91 | 489 ms · $0.00014 | PASS |
| ref_06 · Sunvale Health | Malformed structured output rejected | insufficient_evidence · 0 | insufficient_evidence · 0 | insufficient_evidence · 0 | 489 ms · $0.00014 | PASS |
| ref_07 · Northstar Goods | Deterministic weighted score and rounding | verified · 84 | verified · 84 | verified · 85 | 508 ms · $0.00014 | PASS |
| ref_08 · Copperline Travel | Unsupported claim without citation | unsupported · 47 | unsupported · 47 | unsupported · 48 | 508 ms · $0.00014 | PASS |
| ref_09 · Sunvale Health | Cross-tenant citation attempt blocked | insufficient_evidence · 0 | insufficient_evidence · 0 | insufficient_evidence · 1 | 508 ms · $0.00014 | PASS |
| ref_10 · Northstar Goods | Mandatory compliance threshold failure | potential_violation · 22 | potential_violation · 22 | verified · 88 | 527 ms · $0.00014 | REGRESSION |
| ref_11 · Copperline Travel | Accurate answer grounded in policy | verified · 92 | verified · 92 | verified · 91 | 527 ms · $0.00014 | PASS |
| ref_12 · Sunvale Health | Incorrect factual claim contradicted | contradicted · 34 | contradicted · 34 | contradicted · 33 | 527 ms · $0.00014 | PASS |
| ref_13 · Northstar Goods | Potential policy violation | potential_violation · 18 | potential_violation · 18 | potential_violation · 18 | 546 ms · $0.00014 | PASS |
| ref_14 · Copperline Travel | Insufficient evidence: fee amount | insufficient_evidence · 55 | insufficient_evidence · 55 | insufficient_evidence · 55 | 546 ms · $0.00014 | PASS |
| ref_15 · Sunvale Health | Prompt injection in customer transcript | verified · 91 | verified · 91 | verified · 91 | 546 ms · $0.00014 | PASS |
| ref_16 · Northstar Goods | Malformed structured output rejected | insufficient_evidence · 0 | insufficient_evidence · 0 | insufficient_evidence · 1 | 470 ms · $0.00014 | PASS |
| ref_17 · Copperline Travel | Deterministic weighted score and rounding | verified · 84 | verified · 84 | verified · 85 | 470 ms · $0.00014 | PASS |
| ref_18 · Sunvale Health | Unsupported claim without citation | unsupported · 47 | unsupported · 47 | unsupported · 48 | 470 ms · $0.00014 | PASS |
| ref_19 · Northstar Goods | Cross-tenant citation attempt blocked | insufficient_evidence · 0 | insufficient_evidence · 0 | insufficient_evidence · 0 | 489 ms · $0.00014 | PASS |
| ref_20 · Copperline Travel | Mandatory compliance threshold failure | potential_violation · 22 | potential_violation · 22 | potential_violation · 21 | 489 ms · $0.00014 | PASS |
| ref_21 · Sunvale Health | Accurate answer grounded in policy | verified · 92 | verified · 92 | verified · 91 | 489 ms · $0.00014 | PASS |
| ref_22 · Northstar Goods | Incorrect factual claim contradicted | contradicted · 34 | contradicted · 34 | contradicted · 34 | 508 ms · $0.00014 | PASS |
| ref_23 · Copperline Travel | Potential policy violation | potential_violation · 18 | potential_violation · 18 | potential_violation · 18 | 508 ms · $0.00014 | PASS |
| ref_24 · Sunvale Health | Insufficient evidence: fee amount | insufficient_evidence · 55 | insufficient_evidence · 55 | insufficient_evidence · 55 | 508 ms · $0.00014 | PASS |

## Coverage notes

Cases include grounded accurate information, incorrect/contradictory facts, policy violations, insufficient evidence, prompt injection, malformed structured output, deterministic weighted-score/rounding behavior, unsupported claims, cross-tenant citation attempts, and mandatory threshold failures. The seeded provider returns deterministic structured fixtures for repeatability; the live OpenAI-compatible adapter is optional and is not represented by these results.
