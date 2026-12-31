import { redirectWithCookies, stateCookie } from '../../../../system/social-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  if (!clientId) return Response.redirect(new URL('/?socialSetup=linkedin', request.url));
  const state = crypto.randomUUID();
  const url = new URL('https://www.linkedin.com/oauth/v2/authorization');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', new URL('/api/auth/linkedin/callback', request.url).toString());
  url.searchParams.set('scope', 'openid profile email');
  url.searchParams.set('state', state);
  return redirectWithCookies(url, [stateCookie('linkedin', state)]);
}
