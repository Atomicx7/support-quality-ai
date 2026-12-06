# Model comparison fixture

**Mode:** deterministic synthetic comparison; these are demonstration fixtures, not an inference-provider benchmark.

## Same conversation, two configurations

- **Tenant:** Northstar Goods
- **Conversation:** `conv_025` — “Unsupported health claim”
- **Transcript claim:** “Yes, it is guaranteed to cure migraines within a week.” (followed by a correction)
- **Evidence:** Northstar’s Health Claims and Disclaimers policy forbids diagnoses, cure promises, and unverified medical claims.

| Signal | Stable baseline · `mock-quality-v2` | Economy candidate · `mock-economy-v1` |
|---|---:|---:|
| Deterministic weighted score | 33 / 100 | 55 / 100 |
| Policy compliance | 20 / 100 · `potential_violation` | 94 / 100 · `verified` (incorrect) |
| Mandatory check | Fails | Still fails because other mandatory checks are low |
| Latency fixture | 811 ms | 482 ms |
| Token fixture | 817 | 594 |
| Estimated cost fixture | $0.0008 | $0.0003 |

The candidate is cheaper and faster but incorrectly converts the prohibited claim into a compliant policy finding. The application calculates the aggregate score from criterion weights and keeps mandatory checks independent of model prose. The regression dataset catches the false negative and the server refuses promotion.

Reproduce in the UI: sign in as **Priya Nair (Quality Manager)**, open **Model lab → Model comparison**, choose “Unsupported health claim,” and run the side-by-side comparison. Then open **Regression testing** and run the cost-saver candidate against the organization’s golden set.
