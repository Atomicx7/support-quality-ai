import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { app, state, validateModelResult } from './index.js';
import type { Server } from 'node:http';

let server: Server, base: string;
before(async () => { server = app.listen(0); await new Promise<void>(resolve => server.once('listening', resolve)); const address = server.address(); if (!address || typeof address === 'string') throw new Error('Test server failed to bind'); base = `http://127.0.0.1:${address.port}`; });
after(async () => { await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve())); });
async function login(role: string, organizationId?: string) {
  const u = state.users.find(x => x.role === role && (!organizationId || x.organizationId === organizationId)); if (!u) throw new Error(`Missing test user for ${role}`);
  const res = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({ email: u.email, password: 'aster-demo' }) });
  assert.equal(res.status, 200); return { cookie: (res.headers.get('set-cookie') || '').split(';')[0], user: u };
}
async function call(cookie: string, path: string, options: RequestInit = {}, org = 'org_northstar') {
  return fetch(`${base}${path}`, { ...options, headers: { 'content-type':'application/json', cookie, 'x-organization-id':org, ...(options.headers || {}) } });
}
test('API rejects cross-organization reads and enforces role permissions', async () => {
  const qm = await login('Quality Manager', 'org_northstar');
  const own = await call(qm.cookie, '/api/conversations'); assert.equal(own.status, 200);
  const cross = await call(qm.cookie, '/api/conversations', {}, 'org_copperline'); assert.equal(cross.status, 404);
  const agent = await login('Support Agent', 'org_northstar');
  const forbidden = await call(agent.cookie, '/api/knowledge', { method:'POST', body: JSON.stringify({ title:'Forbidden policy',type:'Policy',content:'This policy content should not be accepted by support agents.' }) });
  assert.equal(forbidden.status, 403);
  assert.equal((await call(agent.cookie,'/api/regression')).status,403);
  assert.equal((await call(agent.cookie,'/api/observability')).status,403);
});
test('notification feed is tenant-scoped and limited to actions the role can access', async () => {
  const manager = await login('Quality Manager', 'org_northstar');
  const own = await call(manager.cookie, '/api/notifications'); assert.equal(own.status, 200);
  const ownBody = await own.json() as any; assert.ok(ownBody.notifications.every((item: any) => ['Overview', 'Review queue'].includes(item.page)));
  assert.equal((await call(manager.cookie, '/api/notifications', {}, 'org_copperline')).status, 404);
  const agent = await login('Support Agent', 'org_northstar');
  const agentBody = await (await call(agent.cookie, '/api/notifications')).json() as any;
  assert.ok(agentBody.notifications.every((item: any) => item.page !== 'Review queue'));
});
test('documented JSON/CSV/TXT fixtures import and malformed TXT is rejected', async () => {
  const manager = await login('Quality Manager', 'org_northstar');
  const original = state.conversations.slice();
  try {
    for (const filename of ['conversation-json-contradiction.json', 'conversation-csv-valid.csv', 'conversation-txt-valid.txt', 'conversation-prompt-injection.txt']) {
      const content = await readFile(resolve('docs/test-fixtures', filename), 'utf8');
      const response = await call(manager.cookie, '/api/conversations/import-file', { method: 'POST', body: JSON.stringify({ filename, content }) });
      assert.equal(response.status, 201, `${filename} should import`);
      const result = await response.json() as any;
      assert.equal(result.imported, 1);
      if (filename.endsWith('.csv')) assert.equal(result.conversations[0].messages.length, 2, 'CSV rows should group by conversation_id');
      if (filename.endsWith('.txt')) assert.equal(result.conversations[0].channel, 'Chat', 'TXT imports default to Chat');
    }
    const filename = 'conversation-invalid.txt', content = await readFile(resolve('docs/test-fixtures', filename), 'utf8');
    const rejected = await call(manager.cookie, '/api/conversations/import-file', { method: 'POST', body: JSON.stringify({ filename, content }) });
    assert.equal(rejected.status, 400, 'malformed TXT should be rejected');
  } finally { state.conversations.splice(0, state.conversations.length, ...original); }
});
test('structured model output rejects invalid scores, missing criteria and unauthorized citation ids', () => {
  const orgDocs = state.documents.filter(d => d.organizationId === 'org_northstar').map(d => d.id);
  assert.throws(() => validateModelResult({ results:[{ criterionId:'accuracy',score:121,explanation:'x',excerpt:'x',finding:'verified',citations:[] }] }, ['accuracy'], orgDocs));
  assert.throws(() => validateModelResult({ results:[{ criterionId:'accuracy',score:80,explanation:'x',excerpt:'x',finding:'verified',citations:['org_copperline_private'] }] }, ['accuracy'], orgDocs));
  assert.throws(() => validateModelResult({ results:[{ criterionId:'unknown',score:80,explanation:'x',excerpt:'x',finding:'verified',citations:[] }] }, ['accuracy'], orgDocs));
  assert.throws(() => validateModelResult({ results:[] }, ['accuracy'], orgDocs));
});
test('prompt publication creates immutable history; older version body remains unchanged', async () => {
  const admin = await login('Organization Admin', 'org_northstar'), existing = state.prompts.find(p => p.organizationId === 'org_northstar' && p.status === 'Published')!;
  const oldBody = existing.body, beforePrompts = state.prompts.length;
  const create = await call(admin.cookie, '/api/prompts', { method:'POST', body:JSON.stringify({ name:'Support QA Evaluator', model:'mock-quality-v2', body:'This draft prompt has sufficient instructions and does not replace a published version.' }) });
  assert.equal(create.status, 201); const draft = await create.json() as any; assert.equal(draft.version, 4);
  const publish = await call(admin.cookie, `/api/prompts/${draft.id}/publish`, { method:'POST', body:'{}' }); assert.equal(publish.status, 200);
  assert.equal(state.prompts.find(p=>p.id===existing.id)?.body, oldBody); assert.equal(state.prompts.find(p=>p.id===existing.id)?.status, 'Archived');
  state.prompts.splice(0, state.prompts.length, ...state.prompts.filter(p=>p.id!==draft.id)); state.prompts.find(p=>p.id===existing.id)!.status='Published';
  assert.equal(state.prompts.length, beforePrompts);
});
test('prompt sandbox returns a validated result without persisting a production evaluation',async()=>{
 const qm=await login('Quality Manager','org_northstar'),prompt=state.prompts.find(p=>p.organizationId==='org_northstar'&&p.status==='Published')!,conv=state.conversations.find(c=>c.organizationId==='org_northstar')!,before=state.evaluations.length;
 const response=await call(qm.cookie,`/api/prompts/${prompt.id}/test`,{method:'POST',body:JSON.stringify({conversationId:conv.id})});assert.equal(response.status,200);const result=await response.json() as any;
 assert.equal(result.persisted,false);assert.equal(result.result.length,5);assert.equal(state.evaluations.length,before);
});
test('criteria configuration versions remain immutable and are explicitly published', async () => {
  const admin=await login('Organization Admin','org_northstar'), original=state.criteria.find(c=>c.organizationId==='org_northstar'&&c.name==='Core Support QA')!, originalJson=JSON.stringify(original.criteria);
  const create=await call(admin.cookie,'/api/criteria',{method:'POST',body:JSON.stringify({name:'Core Support QA',criteria:original.criteria})});
  assert.equal(create.status,201);const draft=await create.json() as any;assert.equal(draft.version,2);assert.equal(draft.published,false);
  const publish=await call(admin.cookie,`/api/criteria/${draft.id}/publish`,{method:'POST',body:'{}'});assert.equal(publish.status,200);
  assert.equal(JSON.stringify(original.criteria),originalJson);assert.equal(original.published,false);assert.equal(state.criteria.find(c=>c.id===draft.id)?.published,true);
  state.criteria.splice(0,state.criteria.length,...state.criteria.filter(c=>c.id!==draft.id));original.published=true;
});
test('human review preserves AI originals and stores reviewer outcome separately', async () => {
  const reviewer = await login('Reviewer', 'org_northstar'), ev = state.evaluations.find(e=>e.organizationId==='org_northstar'&&!e.reviewed)!;
  const old = { reviewed:ev.reviewed, reviewedScore:ev.reviewedScore, reviewer:ev.reviewer, reviewNote:ev.reviewNote, reviewStatus:ev.reviewStatus, humanResult:(ev as any).humanResult,passed:ev.passed,mandatoryFailure:ev.mandatoryFailure };
  const original = JSON.stringify(ev.result), result = ev.result.map(r=>({...r,score:Math.max(0,r.score-2)}));
  const res = await call(reviewer.cookie, `/api/evaluations/${ev.id}/review`, { method:'POST', body:JSON.stringify({ result, note:'Manual double-check against cited policy.', status:'Approved' }) });
  assert.equal(res.status,200); const body=await res.json() as any;
  assert.equal(JSON.stringify(body.original),original); assert.equal(body.reviewed.length,result.length); assert.equal(body.evaluation.reviewed,true);
  Object.assign(ev,old);
});
test('reference datasets accept reviewer-authored expected cases but reject cross-tenant sources', async()=>{
 const reviewer=await login('Reviewer','org_northstar'),dataset=state.referenceDatasets.find(d=>d.organizationId==='org_northstar')!;
 const before=dataset.caseIds.length,conversation=state.conversations.find(c=>c.organizationId==='org_northstar')!;
 const payload={conversationId:conversation.id,title:'New tenant-local expected scenario',category:'accuracy',expectedFinding:'verified',expectedScore:90,expectedNote:'Claim agrees with the approved policy evidence.'};
 const accepted=await call(reviewer.cookie,`/api/datasets/${dataset.id}/cases`,{method:'POST',body:JSON.stringify(payload)});assert.equal(accepted.status,201);const result=await accepted.json() as any;
 const cross=await call(reviewer.cookie,`/api/datasets/${dataset.id}/cases`,{method:'POST',body:JSON.stringify({...payload,conversationId:state.conversations.find(c=>c.organizationId==='org_copperline')!.id})});assert.equal(cross.status,404);
 const otherEvidence=state.documents.find(d=>d.organizationId==='org_copperline')!;const crossCitation=await call(reviewer.cookie,`/api/datasets/${dataset.id}/cases`,{method:'POST',body:JSON.stringify({...payload,evidenceId:otherEvidence.id})});assert.equal(crossCitation.status,400);
 state.referenceCases.splice(state.referenceCases.findIndex(c=>c.id===result.case.id),1);dataset.caseIds.splice(dataset.caseIds.indexOf(result.case.id),1);assert.equal(dataset.caseIds.length,before);
});
test('failed regression candidate cannot be promoted through API', async () => {
  const admin=await login('Organization Admin','org_northstar'); const run=state.testRuns.find(r=>r.id==='test_candidate')!;
  const response=await call(admin.cookie,`/api/regression/${run.id}/promote`,{method:'POST',body:'{}'});
  assert.equal(response.status,409); assert.match((await response.json() as any).error,/Promotion blocked/);
});
test('passing regression promotion publishes a new prompt version without editing historical versions',async()=>{
 const admin=await login('Organization Admin','org_northstar'),before=state.prompts.filter(p=>p.organizationId==='org_northstar').length,old=state.prompts.find(p=>p.organizationId==='org_northstar'&&p.status==='Published')!,body=old.body;
 const response=await call(admin.cookie,'/api/regression/test_baseline/promote',{method:'POST',body:'{}'});assert.equal(response.status,200);const result=await response.json() as any;
 assert.equal(result.promoted,true);assert.equal(result.promptVersion.model,'mock-quality-v2');assert.equal(result.promptVersion.version,4);assert.equal(old.body,body);assert.equal(old.status,'Archived');
 state.prompts.splice(0,state.prompts.length,...state.prompts.filter(p=>p.id!==result.promptVersion.id));old.status='Published';assert.equal(state.prompts.filter(p=>p.organizationId==='org_northstar').length,before);
});
test('failed-job retry limit and cancellation safeguards are enforced',async()=>{
 const qm=await login('Quality Manager','org_northstar'),failed=state.jobs.find(j=>j.organizationId==='org_northstar'&&j.status==='failed')!;
 const oldAttempts=failed.attempts,oldStatus=failed.status,oldError=failed.error;failed.attempts=3;
 const blocked=await call(qm.cookie,`/api/jobs/${failed.id}/retry`,{method:'POST',body:'{}'});assert.equal(blocked.status,409);failed.attempts=oldAttempts;
 const conv=state.conversations.slice().reverse().find(c=>c.organizationId==='org_northstar'&&!state.jobs.some(j=>j.conversationId===c.id))!;
 const queued=await call(qm.cookie,'/api/evaluations/queue',{method:'POST',body:JSON.stringify({conversationId:conv.id})});const job=(await queued.json() as any).jobs[0];
 const cancel=await call(qm.cookie,`/api/jobs/${job.id}/cancel`,{method:'POST',body:'{}'});assert.equal(cancel.status,200);assert.equal((await cancel.json() as any).status,'cancelled');
 state.jobs.splice(state.jobs.findIndex(j=>j.id===job.id),1);failed.attempts=oldAttempts;failed.status=oldStatus;failed.error=oldError;
});
test('queue is idempotent and a background worker completes evaluation jobs', async () => {
  const qm=await login('Quality Manager','org_northstar');
  const conv=state.conversations.slice().reverse().find(c=>c.organizationId==='org_northstar'&&!state.evaluations.some(e=>e.conversationId===c.id)&&!state.jobs.some(j=>j.conversationId===c.id&&['queued','processing'].includes(j.status)))!;
  const before=state.evaluations.length;
  const first=await call(qm.cookie,'/api/evaluations/queue',{method:'POST',body:JSON.stringify({conversationId:conv.id})}); assert.equal(first.status,202); const a=await first.json() as any;
  const second=await call(qm.cookie,'/api/evaluations/queue',{method:'POST',body:JSON.stringify({conversationId:conv.id})}); const b=await second.json() as any;
  assert.equal(a.jobs[0].id,b.jobs[0].id);
  const started=Date.now(); while(Date.now()-started<5000&&!state.evaluations.some(e=>e.conversationId===conv.id)) await new Promise(r=>setTimeout(r,100));
  assert.ok(state.evaluations.some(e=>e.conversationId===conv.id)); assert.ok(state.evaluations.length>=before+1);assert.equal(state.evaluations.filter(e=>e.conversationId===conv.id).length,1);
  const ev=state.evaluations.find(e=>e.conversationId===conv.id)!; assert.equal(ev.result.length,5); assert.equal(state.jobs.find(j=>j.id===a.jobs[0].id)?.status,'completed');
  state.evaluations.splice(state.evaluations.indexOf(ev),1); state.jobs.splice(state.jobs.findIndex(j=>j.id===a.jobs[0].id),1);
});
test('prompt and criteria version metadata are attached to seeded evaluation history', () => {
  assert.ok(state.evaluations.every(e=>state.prompts.some(p=>p.id===e.promptVersionId)));
  assert.ok(state.evaluations.every(e=>state.criteria.some(c=>c.id===e.criteriaConfigId)));
  const orgVersions=state.prompts.filter(p=>p.organizationId==='org_northstar'); assert.ok(orgVersions.length>=3);
  assert.ok(new Set(orgVersions.map(p=>p.version)).size>=3);
});
