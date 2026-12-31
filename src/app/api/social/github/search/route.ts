import { githubHeaders } from '../../../../../system/social-auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100) ?? '';
  if (!query) return Response.json({ items: [] });
  const response = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(`${query} user:Anshgtm`)}&per_page=30&sort=updated`, { headers: githubHeaders(), cache: 'no-store' });
  if (!response.ok) return Response.json({ error: 'Repository search is unavailable right now.' }, { status: response.status });
  const data = await response.json();
  return Response.json({ items: data.items ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
}
