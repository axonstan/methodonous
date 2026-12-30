import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { parse } from 'yaml';
import { verifyCI } from '../scripts/verify-ci.ts';

test('push checks and optional E2E have disjoint triggers', () => {
  const ci = parse(readFileSync('.github/workflows/ci.yml', 'utf8'));
  expect(ci.on).toEqual({ push: { branches: ['**'] }, workflow_dispatch: null });
  expect(ci.jobs.checks.if).toBe("github.event_name == 'push'");
  expect(ci.jobs.checks.strategy.matrix.check).toEqual(['lint', 'test', 'build']);
  expect(ci.jobs.e2e.if).toBe("github.event_name == 'workflow_dispatch'");
});

const env = { GITHUB_REF: 'refs/heads/main', GITHUB_SHA: 'abc', GITHUB_REPOSITORY: 'a/b', GH_TOKEN: 'test' };
const run = { id: 1, event: 'push', head_branch: 'main', head_sha: 'abc', status: 'completed', conclusion: 'success' };
const jobs = ['lint', 'test', 'build'].map(name => ({ name, conclusion: 'success' }));
function api(runs = [run], results = jobs) {
  return async (url: Parameters<typeof fetch>[0]) => {
    if (String(url).endsWith('/workflows/ci.yml/runs?branch=main&event=push&head_sha=abc&per_page=1')) {
      return Response.json({ workflow_runs: runs });
    }
    expect(String(url)).toMatch(/runs\/1\/jobs\?filter=latest$/);
    return Response.json({ jobs: results });
  };
}

test('only successful push checks at the dispatch SHA permit deployment', async () => {
  await verifyCI(env, api());
  await expect(verifyCI({ ...env, GITHUB_REF: 'refs/heads/dev' }, api())).rejects.toThrow();
  for (const change of [{ head_sha: 'other' }, { head_branch: 'dev' }, { event: 'workflow_dispatch' },
    { status: 'in_progress' }, { conclusion: 'failure' }]) {
    await expect(verifyCI(env, api([{ ...run, ...change }]))).rejects.toThrow();
  }
  await expect(verifyCI(env, api([]))).rejects.toThrow();
  await expect(verifyCI(env, api([run], jobs.slice(1)))).rejects.toThrow();
  await expect(verifyCI(env, api([run], [...jobs.slice(1), { name: 'lint', conclusion: 'skipped' }]))).rejects.toThrow();
  await expect(verifyCI(env, async () => Response.error())).rejects.toThrow();
});

test('Pages deploy is manual, gated and publishes only the static export', () => {
  const workflow = parse(readFileSync('.github/workflows/deploy.yml', 'utf8'));
  expect(workflow.on).toBe('workflow_dispatch');
  expect(workflow.concurrency['cancel-in-progress']).toBe(false);
  const { build, deploy } = workflow.jobs;
  const steps = build.steps;
  const gate = steps.findIndex((s: { run?: string }) => s.run === 'node scripts/verify-ci.ts');
  expect(gate).toBeGreaterThan(0);
  expect(steps.slice(gate + 1)).toMatchObject([
    { run: 'npm ci' }, { run: 'npm run build:pages' },
    { uses: 'actions/upload-pages-artifact@v3', with: { path: 'out', 'retention-days': 1 } },
  ]);
  expect(deploy.needs).toBe('build');
  expect(deploy.environment.name).toBe('github-pages');
  expect(deploy.permissions).toEqual({ pages: 'write', 'id-token': 'write' });
  expect(deploy.steps[0].uses).toBe('actions/deploy-pages@v4');
});
