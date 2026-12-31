import { githubHeaders, jsonError, readCookie, requireGithubLogin, sameOrigin } from '../../../../../system/social-auth';

export const dynamic = 'force-dynamic';

async function updateStar(request: Request, method: 'PUT' | 'DELETE') {
  if (!sameOrigin(request)) return jsonError('Origin check failed.', 403);
  const token = readCookie(request, 'strata_github_access');
  if (!token) return jsonError('Connect GitHub to star repositories.', 401);
  const identityError = await requireGithubLogin(token, 'Anshgtm');
  if (identityError) return identityError;
  const params = new URL(request.url).searchParams;
  const owner = params.get('owner')?.trim() ?? '';
  const repo = params.get('repo')?.trim() ?? '';
  if (!/^[\w.-]{1,39}$/.test(owner) || !/^[\w.-]{1,100}$/.test(repo)) return jsonError('Invalid repository name.');
  const response = await fetch(`https://api.github.com/user/starred/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { method, headers: githubHeaders(token), cache: 'no-store' });
  return response.ok || response.status === 204 ? new Response(null, { status: 204 }) : jsonError('GitHub could not update the star.', response.status);
}

export async function PUT(request: Request) { return updateStar(request, 'PUT'); }
export async function DELETE(request: Request) { return updateStar(request, 'DELETE'); }
