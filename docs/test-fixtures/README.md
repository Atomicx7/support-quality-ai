# Synthetic test fixtures

These files are safe, fake data for exercising the Aster demo. They contain no real customer information.

## Quick test path

1. Sign in with a role that can add knowledge, such as `arjun.mehta@demo.aster.test` (Organization Admin). Password: `aster-demo`.
2. Open **Knowledge base → Add document**. Use `sample-refund-policy.txt` as the optional text upload. Keep the type as **Policy** and click **Add document**.
3. Open **Conversations → Import conversations** and import each of these separately:
   - `conversation-json-contradiction.json`
   - `conversation-csv-valid.csv`
   - `conversation-txt-valid.txt`
   - `conversation-prompt-injection.txt`
4. For a negative parser check, try `conversation-invalid.txt`. It is intentionally malformed and should be rejected with a format error.
5. Sign in as `priya.nair@demo.aster.test` (Quality Manager), open the imported contradiction transcript, and queue an evaluation. In the deterministic mock mode, the agent's “60 days” statement should be classified as contradicted against the 30-day return policy. The policy citation is tenant-scoped.
6. Sign in as `dev.patel@demo.aster.test` (Reviewer) to test human review. Edit a score/finding, add a note, and approve or reject; check that the AI-original result remains visible.
7. For the pre-seeded model comparison and regression-gate demo, use **Model lab → Model comparison**, choose **Unsupported health claim**, then open **Regression testing** and run the economy candidate. Promotion should be blocked for the seeded failing candidate.

All demo accounts use `aster-demo`. Use **Northstar Goods** for these fixtures. Import is limited to JSON, CSV, and TXT files under 2 MB; the TXT conversation importer assigns the Chat channel automatically. The contradiction result above is specific to the built-in deterministic mock evaluator. Optional live-provider output can differ.
