import { accessCookie, readCookie, redirectWithCookies, clearedCookie } from '../../../../../system/social-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = readCookie(request, 'strata_github_oauth_state');
  const destination = new URL('/', request.url);
  const stateClear = clearedCookie('strata_github_oauth_state', '/api/auth/github');
  if (!code || !state || !expectedState || state !== expectedState) {
    destination.searchParams.set('socialError', 'github-state');
    return redirectWithCookies(destination, [stateClear]);
  }
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    destination.searchParams.set('socialError', 'github-config');
    return redirectWithCookies(destination, [stateClear]);
  }
  const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: new URL('/api/auth/github/callback', process.env.GITHUB_CALLBACK_ORIGIN || (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : request.url)).toString(), state }),
    cache: 'no-store',
  });
  const tokenData = await tokenResponse.json() as { access_token?: string; expires_in?: number; error?: string };
  if (!tokenResponse.ok || !tokenData.access_token) {
    destination.searchParams.set('socialError', 'github-token');
    return redirectWithCookies(destination, [stateClear]);
  }
  destination.searchParams.set('socialConnected', 'github');
  return redirectWithCookies(destination, [stateClear, accessCookie('github', tokenData.access_token, tokenData.expires_in ?? 28800)]);
}
