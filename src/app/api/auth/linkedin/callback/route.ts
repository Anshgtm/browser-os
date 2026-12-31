import { accessCookie, clearedCookie, readCookie, redirectWithCookies } from '../../../../../system/social-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = readCookie(request, 'strata_linkedin_oauth_state');
  const destination = new URL('/', request.url);
  const stateClear = clearedCookie('strata_linkedin_oauth_state', '/api/auth/linkedin');
  if (!code || !state || !expectedState || state !== expectedState) {
    destination.searchParams.set('socialError', 'linkedin-state');
    return redirectWithCookies(destination, [stateClear]);
  }
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    destination.searchParams.set('socialError', 'linkedin-config');
    return redirectWithCookies(destination, [stateClear]);
  }
  const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: new URL('/api/auth/linkedin/callback', request.url).toString(), client_id: clientId, client_secret: clientSecret }),
    cache: 'no-store',
  });
  const tokenData = await tokenResponse.json() as { access_token?: string; expires_in?: number };
  if (!tokenResponse.ok || !tokenData.access_token) {
    destination.searchParams.set('socialError', 'linkedin-token');
    return redirectWithCookies(destination, [stateClear]);
  }
  destination.searchParams.set('socialConnected', 'linkedin');
  return redirectWithCookies(destination, [stateClear, accessCookie('linkedin', tokenData.access_token, tokenData.expires_in ?? 3600)]);
}
