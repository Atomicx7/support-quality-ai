import { Pool } from 'pg';
import { readFile } from 'node:fs/promises';
import type { AppState } from './domain.js';

export function hashedEmbedding(text: string): number[] {
  // Lightweight, reproducible 128-d hashing-vector fallback. It is deliberately not represented as a learned embedding;
  // a configured production embedding provider can replace this strategy without changing document ownership rules.
  const vector = Array(128).fill(0) as number[];
  const terms = text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(x => x.length > 2);
  for (const term of terms) {
    let hash = 2166136261;
    for (let i = 0; i < term.length; i++) hash = Math.imul(hash ^ term.charCodeAt(i), 16777619);
    const index = (hash >>> 0) % vector.length;
    vector[index] += (hash & 1) ? 1 : -1;
    if (term.length > 5) { const bi = ((hash >>> 7) + term.length * 13) % vector.length; vector[bi] += (hash & 2) ? 0.4 : -0.4; }
  }
  const norm = Math.sqrt(vector.reduce((sum, x) => sum + x * x, 0)) || 1;
  return vector.map(x => Number((x / norm).toFixed(7)));
}
export function cosineSimilarity(a: number[], b: number[]): number {
  let product = 0, a2 = 0, b2 = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) { product += a[i] * b[i]; a2 += a[i] ** 2; b2 += b[i] ** 2; }
  return product / (Math.sqrt(a2 * b2) || 1);
}

export class PostgresStore {
  private pool: Pool;
  constructor(connectionString: string) { this.pool = new Pool({ connectionString, max: 8, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 6_000 }); }
  async initialize(seed: AppState): Promise<AppState> {
    await this.pool.query('SELECT 1');
    await this.pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
    const count = await this.pool.query('SELECT count(*)::int AS n FROM organizations');
    if (count.rows[0].n === 0) { await this.save(seed); return seed; }
    const load = async (table: string) => (await this.pool.query(`SELECT payload FROM ${table}`)).rows.map(r => r.payload);
    const organizations = (await this.pool.query('SELECT id,name,slug FROM organizations ORDER BY id')).rows;
    const [users, conversations, documents, criteria, prompts, evaluations, referenceCases, referenceDatasets, testRuns, jobs] = await Promise.all([
      load('users'), load('conversations'), load('knowledge_documents'), load('criteria_configs'), load('prompt_versions'), load('evaluations'), load('reference_cases'), load('reference_datasets'), load('regression_runs'), load('evaluation_jobs'),
    ]);
    const recoveredJobs=jobs.map((job:any)=>job.status==='processing'?{...job,status:'failed',error:'Worker restarted while processing. Safe manual retry available.'}:job);
    return { ...seed, organizations, users, conversations, documents, criteria, prompts, evaluations, referenceCases, referenceDatasets, testRuns, jobs:recoveredJobs, sessions: new Map() };
  }
  async save(state: AppState): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.is_super_admin','true',true)");
      for (const o of state.organizations) await client.query(`INSERT INTO organizations(id,name,slug) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,slug=EXCLUDED.slug`, [o.id,o.name,o.slug]);
      for (const u of state.users) await client.query(`INSERT INTO users(id,organization_id,name,email,role,password_hash,active,payload) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb) ON CONFLICT(id) DO UPDATE SET organization_id=EXCLUDED.organization_id,name=EXCLUDED.name,email=EXCLUDED.email,role=EXCLUDED.role,password_hash=EXCLUDED.password_hash,active=EXCLUDED.active,payload=EXCLUDED.payload`, [u.id,u.organizationId,u.name,u.email,u.role,u.passwordHash,u.active,JSON.stringify(u)]);
      for (const c of state.conversations) await client.query(`INSERT INTO conversations(id,organization_id,subject,channel,assigned_agent_id,created_at,payload) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT(id) DO UPDATE SET subject=EXCLUDED.subject,channel=EXCLUDED.channel,assigned_agent_id=EXCLUDED.assigned_agent_id,created_at=EXCLUDED.created_at,payload=EXCLUDED.payload`, [c.id,c.organizationId,c.subject,c.channel,c.agentId,c.createdAt,JSON.stringify(c)]);
      for (const d of state.documents) await client.query(`INSERT INTO knowledge_documents(id,organization_id,title,doc_type,version,content,embedding,updated_at,payload) VALUES($1,$2,$3,$4,$5,$6,$7::vector,$8,$9::jsonb) ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,doc_type=EXCLUDED.doc_type,version=EXCLUDED.version,content=EXCLUDED.content,embedding=EXCLUDED.embedding,updated_at=EXCLUDED.updated_at,payload=EXCLUDED.payload`, [d.id,d.organizationId,d.title,d.type,d.version,d.content,`[${hashedEmbedding(`${d.title} ${d.content}`).join(',')}]`,d.updatedAt,JSON.stringify(d)]);
      for (const c of state.criteria) await client.query(`INSERT INTO criteria_configs(id,organization_id,name,version,published,payload) VALUES($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT(id) DO UPDATE SET published=EXCLUDED.published,payload=EXCLUDED.payload`, [c.id,c.organizationId,c.name,c.version,c.published,JSON.stringify(c)]);
      for (const p of state.prompts) await client.query(`INSERT INTO prompt_versions(id,organization_id,name,version,model,status,payload) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT(id) DO UPDATE SET model=EXCLUDED.model,status=EXCLUDED.status,payload=EXCLUDED.payload`, [p.id,p.organizationId,p.name,p.version,p.model,p.status,JSON.stringify(p)]);
      for (const e of state.evaluations) await client.query(`INSERT INTO evaluations(id,organization_id,conversation_id,score,status,model,prompt_version_id,criteria_config_id,result,human_result,latency_ms,tokens,cost_usd,created_at,execution_id,payload) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11,$12,$13,$14,$15,$16::jsonb) ON CONFLICT(id) DO UPDATE SET score=EXCLUDED.score,status=EXCLUDED.status,result=EXCLUDED.result,human_result=EXCLUDED.human_result,payload=EXCLUDED.payload`, [e.id,e.organizationId,e.conversationId,e.score,e.status,e.model,e.promptVersionId,e.criteriaConfigId,JSON.stringify(e.result),JSON.stringify((e as any).humanResult || null),e.latencyMs,e.tokens,e.costUsd,e.createdAt,e.executionId,JSON.stringify(e)]);
      for (const j of state.jobs) await client.query(`INSERT INTO evaluation_jobs(id,organization_id,conversation_id,status,attempts,created_at,error,payload) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb) ON CONFLICT(id) DO UPDATE SET status=EXCLUDED.status,attempts=EXCLUDED.attempts,error=EXCLUDED.error,payload=EXCLUDED.payload`, [j.id,j.organizationId,j.conversationId,j.status,j.attempts,j.createdAt,j.error || null,JSON.stringify(j)]);
      for (const d of state.referenceDatasets) await client.query(`INSERT INTO reference_datasets(id,organization_id,name,description,created_at,payload) VALUES($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,payload=EXCLUDED.payload`, [d.id,d.organizationId,d.name,d.description,d.createdAt,JSON.stringify(d)]);
      for (const r of state.referenceCases) await client.query(`INSERT INTO reference_cases(id,organization_id,conversation_id,expected_finding,expected_score,payload) VALUES($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT(id) DO UPDATE SET expected_finding=EXCLUDED.expected_finding,expected_score=EXCLUDED.expected_score,payload=EXCLUDED.payload`, [r.id,r.organizationId,r.conversationId,r.expectedFinding,r.expectedScore,JSON.stringify(r)]);
      for (const t of state.testRuns) { const orgId = state.referenceCases.find(c => t.results.some(x => x.caseId === c.id))?.organizationId || state.organizations[0].id; await client.query(`INSERT INTO regression_runs(id,organization_id,model,accuracy,precision,recall,score_deviation,passed,payload) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) ON CONFLICT(id) DO UPDATE SET accuracy=EXCLUDED.accuracy,precision=EXCLUDED.precision,recall=EXCLUDED.recall,score_deviation=EXCLUDED.score_deviation,passed=EXCLUDED.passed,payload=EXCLUDED.payload`, [t.id,orgId,t.model,t.accuracy,t.precision,t.recall,t.meanAbsoluteScoreDeviation,t.passed,JSON.stringify(t)]); }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  }
  async close() { await this.pool.end(); }
}
