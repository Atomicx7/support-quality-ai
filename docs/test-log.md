# Automated verification log

**Environment:** Node.js 22.22.3, npm 10.9.8, synthetic/mock mode, no provider key.  
**Run date:** 2026-12-05 UTC.

```text
$ npm run build
✓ TypeScript project build
✓ Vite production build (1579 modules transformed)

$ npm test
ℹ tests 18
ℹ suites 0
ℹ pass 18
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 3171.171509

$ npm run seed
Seed contract: 3 organizations · 20 users · 21 knowledge documents ·
100 conversations · 6 criteria configurations · 9 prompt versions ·
36 completed evaluations · 24 reference cases.
Wrote docs/evaluation-results.json and docs/evaluation-results.md.

$ npm audit
found 0 vulnerabilities
```

Docker/PostgreSQL execution was not run in this environment because Docker is not installed. Docker Compose configuration and the pgvector schema are included; verify the compose path on the submission machine before recording.
