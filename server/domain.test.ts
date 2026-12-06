import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeedState, canAccessOrganization, canPerform, calculateMetrics, violatesMandatory, weightedScore, type CriterionResult } from './domain.js';

const state = buildSeedState();
const config = state.criteria[0].criteria;
const sample: CriterionResult[] = config.map(c => ({ criterionId: c.id, name: c.name, score: c.id === 'policy' ? 60 : 80, explanation: 'fixture', excerpt: 'fixture excerpt', finding: 'verified', citations: [], mandatory: c.mandatory }));

test('seed set meets the minimum reproducible demo data contract', () => {
  assert.equal(state.organizations.length, 3);
  assert.ok(state.users.length >= 20);
  assert.ok(state.documents.length >= 20);
  assert.ok(state.conversations.length >= 100);
  assert.ok(state.criteria.length >= 5);
  assert.ok(state.prompts.length >= 3);
  assert.ok(state.evaluations.length >= 30);
  assert.ok(state.referenceCases.length >= 20);
});

test('weighted score is deterministic and ignores no configured criterion weights', () => {
  assert.equal(weightedScore(sample, config), 74);
  assert.equal(weightedScore(sample, config), weightedScore(sample, config));
  assert.equal(weightedScore([], config), 0);
});

test('mandatory checks fail deterministically below their thresholds', () => {
  assert.equal(violatesMandatory(sample, config), true);
  assert.equal(violatesMandatory(config.map(c => ({ ...sample.find(x => x.criterionId === c.id)!, score: 90 })), config), false);
});

test('organization access is denied except for Super Admin', () => {
  const agent = state.users.find(u => u.role === 'Support Agent')!;
  assert.ok(agent.organizationId);
  assert.equal(canAccessOrganization(agent, agent.organizationId!), true);
  assert.equal(canAccessOrganization(agent, 'org_sunvale'), false);
  const root = state.users.find(u => u.role === 'Super Admin')!;
  assert.equal(canAccessOrganization(root, 'org_sunvale'), true);
});

test('role permission matrix grants only intended operations', () => {
  const admin = state.users.find(u => u.role === 'Organization Admin')!;
  const qm = state.users.find(u => u.role === 'Quality Manager')!;
  const reviewer = state.users.find(u => u.role === 'Reviewer')!;
  const agent = state.users.find(u => u.role === 'Support Agent')!;
  const org = admin.organizationId!;
  assert.equal(canPerform(admin, 'admin', org), true);
  assert.equal(canPerform(qm, 'review', org), true);
  assert.equal(canPerform(reviewer, 'evaluate', org), true);
  assert.equal(canPerform(agent, 'import', org), true);
  assert.equal(canPerform(agent, 'review', org), false);
  assert.equal(canPerform(qm, 'admin', org), false);
  assert.equal(canPerform(admin, 'admin', 'org_sunvale'), false);
});

test('regression metrics expose the policy-false-positive recall loss', () => {
  const candidate = state.testRuns.find(r => r.id === 'test_candidate')!;
  const baseline = state.testRuns.find(r => r.id === 'test_baseline')!;
  assert.equal(baseline.passed, true);
  assert.equal(candidate.passed, false);
  assert.ok(candidate.accuracy < candidate.threshold);
  assert.ok(candidate.recall < 1);
  const metrics = calculateMetrics(candidate.results);
  assert.equal(metrics.accuracy, candidate.accuracy);
});
