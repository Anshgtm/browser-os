import { redirectWithCookies, stateCookie } from '../../../../system/social-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) return Response.redirect(new URL('/?socialSetup=github', request.url));
  const state = crypto.randomUUID();
  const callback = new URL('/api/auth/github/callback', process.env.GITHUB_CALLBACK_ORIGIN || (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : request.url)).toString();
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', callback);
  url.searchParams.set('scope', 'read:user public_repo');
  url.searchParams.set('state', state);
  return redirectWithCookies(url, [stateCookie('github', state)]);
}
