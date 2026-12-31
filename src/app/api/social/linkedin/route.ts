import { jsonError, readCookie } from '../../../../system/social-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const token = readCookie(request, 'strata_linkedin_access');
  if (!token) return jsonError('Connect LinkedIn to view the profile fields approved for this app.', 401);
  const response = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    cache: 'no-store',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) return jsonError('LinkedIn profile data could not be loaded.', response.status);
  return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
}
