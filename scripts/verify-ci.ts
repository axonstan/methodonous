export async function verifyCI(env: Record<string, string | undefined>, request = fetch) {
  const { GITHUB_REF, GITHUB_SHA: sha, GITHUB_REPOSITORY: repo, GH_TOKEN } = env;
  if (GITHUB_REF !== 'refs/heads/main' || !sha || !repo || !GH_TOKEN) {
    throw new Error('Deployment requires main and GitHub Actions credentials');
  }
  async function get(path: string) {
    const response = await request(`https://api.github.com/repos/${repo}/actions/${path}`, {
      headers: { Authorization: `Bearer ${GH_TOKEN}` },
    });
    if (!response.ok) throw new Error(`Actions API returned ${response.status}`);
    return response.json();
  }

  const { workflow_runs } = await get(
    `workflows/ci.yml/runs?branch=main&event=push&head_sha=${sha}&per_page=1`,
  );
  const run = workflow_runs[0];
  if (run?.event !== 'push' || run.head_branch !== 'main' || run.head_sha !== sha ||
      run.status !== 'completed' || run.conclusion !== 'success') {
    throw new Error(`No successful push CI for main at ${sha}`);
  }
  const { jobs } = await get(`runs/${run.id}/jobs?filter=latest`);
  for (const name of ['lint', 'test', 'build']) {
    const matches = jobs.filter((job: { name: string }) => job.name === name);
    if (matches.length !== 1 || matches[0].conclusion !== 'success') {
      throw new Error(`Missing or unsuccessful job: ${name}`);
    }
  }
}

if (import.meta.main) await verifyCI(process.env);
