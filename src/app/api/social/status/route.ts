import { readCookie } from '../../../../system/social-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return Response.json({
    githubConnected: Boolean(readCookie(request, 'strata_github_access')),
    linkedinConnected: Boolean(readCookie(request, 'strata_linkedin_access')),
    githubConfigured: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    linkedinConfigured: Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET),
  }, { headers: { 'Cache-Control': 'no-store' } });
}
