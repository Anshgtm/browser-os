export function readCookie(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const pair = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  if (!pair) return undefined;
  try { return decodeURIComponent(pair.slice(name.length + 1)); } catch { return undefined; }
}

function cookie(name: string, value: string, maxAge: number, path: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function stateCookie(provider: string, value: string) {
  return cookie(`strata_${provider}_oauth_state`, value, 600, `/api/auth/${provider}`);
}

export function accessCookie(provider: string, value: string, maxAge = 60 * 60 * 8) {
  return cookie(`strata_${provider}_access`, value, maxAge, '/api/social');
}

export function clearedCookie(name: string, path: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${name}=; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function redirectWithCookies(url: URL, cookies: string[]) {
  const response = new Response(null, { status: 302, headers: { Location: url.toString(), 'Cache-Control': 'no-store' } });
  cookies.forEach((value) => response.headers.append('Set-Cookie', value));
  return response;
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  return Boolean(origin && origin === new URL(request.url).origin);
}

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function githubHeaders(token?: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function requireGithubLogin(token: string, expectedLogin: string): Promise<Response | undefined> {
  const response = await fetch('https://api.github.com/user', {
    headers: githubHeaders(token),
    cache: 'no-store',
  });
  if (!response.ok) return jsonError('GitHub authentication could not be verified.', response.status);
  const identity = await response.json().catch(() => ({})) as { login?: unknown };
  if (typeof identity.login !== 'string') return jsonError('GitHub authentication returned an invalid account identity.', 502);
  if (identity.login.toLowerCase() !== expectedLogin.toLowerCase()) {
    return jsonError(`Connect the GitHub account @${expectedLogin} to use this application.`, 403);
  }
}
