import { githubHeaders, jsonError, readCookie, requireGithubLogin, sameOrigin } from '../../../../../system/social-auth';

export const dynamic = 'force-dynamic';

async function repositoryData(request: Request) {
  const params = new URL(request.url).searchParams;
  const owner = params.get('owner')?.trim() ?? '';
  const repo = params.get('repo')?.trim() ?? '';
  if (!/^[\w.-]{1,39}$/.test(owner) || !/^[\w.-]{1,100}$/.test(repo)) return { error: 'Invalid repository name.' as const };
  const token = readCookie(request, 'strata_github_access');
  const headers = githubHeaders(token);
  const base = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const [repositoryResponse, languagesResponse, issuesResponse, starredResponse] = await Promise.all([
    fetch(base, { headers, cache: 'no-store' }),
    fetch(`${base}/languages`, { headers, cache: 'no-store' }),
    fetch(`${base}/issues?state=open&per_page=30&sort=updated`, { headers, cache: 'no-store' }),
    token ? fetch(`https://api.github.com/user/starred/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { headers, cache: 'no-store' }) : Promise.resolve(undefined),
  ]);
  if (!repositoryResponse.ok) return { error: 'Repository could not be loaded.' as const, status: repositoryResponse.status };
  return {
    repository: await repositoryResponse.json(),
    languages: languagesResponse.ok ? await languagesResponse.json() : {},
    issues: issuesResponse.ok ? await issuesResponse.json() : [],
    starred: starredResponse?.status === 204,
    authenticated: Boolean(token),
  };
}

export async function GET(request: Request) {
  const result = await repositoryData(request);
  if ('error' in result) return jsonError(String(result.error ?? 'Repository unavailable.'), result.status ?? 400);
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError('Origin check failed.', 403);
  const token = readCookie(request, 'strata_github_access');
  if (!token) return jsonError('Connect GitHub to create issues.', 401);
  const identityError = await requireGithubLogin(token, 'Anshgtm');
  if (identityError) return identityError;
  const params = new URL(request.url).searchParams;
  const owner = params.get('owner')?.trim() ?? '';
  const repo = params.get('repo')?.trim() ?? '';
  if (!/^[\w.-]{1,39}$/.test(owner) || !/^[\w.-]{1,100}$/.test(repo)) return jsonError('Invalid repository name.');
  const body = await request.json().catch(() => ({})) as { title?: string; body?: string };
  const title = body.title?.trim().slice(0, 200) ?? '';
  const issueBody = body.body?.trim().slice(0, 6000) ?? '';
  if (!title) return jsonError('Issue title is required.');
  const response = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues`, {
    method: 'POST', headers: { ...githubHeaders(token), 'Content-Type': 'application/json' }, body: JSON.stringify({ title, body: issueBody }), cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  return Response.json(data, { status: response.status, headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return jsonError('Origin check failed.', 403);
  const token = readCookie(request, 'strata_github_access');
  if (!token) return jsonError('Connect GitHub to manage issues.', 401);
  const identityError = await requireGithubLogin(token, 'Anshgtm');
  if (identityError) return identityError;
  const params = new URL(request.url).searchParams;
  const owner = params.get('owner')?.trim() ?? '';
  const repo = params.get('repo')?.trim() ?? '';
  const body = await request.json().catch(() => ({})) as { issueNumber?: number };
  if (!/^[\w.-]{1,39}$/.test(owner) || !/^[\w.-]{1,100}$/.test(repo) || !Number.isInteger(body.issueNumber) || (body.issueNumber ?? 0) < 1) return jsonError('Invalid issue details.');
  const response = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/issues/${body.issueNumber}`, {
    method: 'PATCH', headers: { ...githubHeaders(token), 'Content-Type': 'application/json' }, body: JSON.stringify({ state: 'closed' }), cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  return Response.json(data, { status: response.status, headers: { 'Cache-Control': 'no-store' } });
}
