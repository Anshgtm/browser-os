import { githubHeaders, readCookie, requireGithubLogin } from '../../../../system/social-auth';

export const dynamic = 'force-dynamic';
const USER = 'Anshgtm';
const API = 'https://api.github.com';

type GraphContributionDay = {
  date: string;
  contributionCount: number;
  weekday: number;
  color: string;
};

type GraphPinnedRepository = {
  id: string;
  name: string;
  description: string | null;
  url: string;
  stargazerCount?: number | null;
  forkCount?: number | null;
  isPrivate?: boolean | null;
  updatedAt?: string | null;
  primaryLanguage?: { name?: string | null } | null;
  issues?: { totalCount?: number | null } | null;
};

type GraphUser = {
  pinnedItems?: { nodes?: Array<GraphPinnedRepository | null> | null } | null;
  contributionsCollection?: {
    contributionCalendar?: {
      totalContributions?: number | null;
      weeks?: Array<{
        firstDay?: string | null;
        contributionDays?: Array<GraphContributionDay | null> | null;
      } | null> | null;
    } | null;
  } | null;
};

export async function GET(request: Request) {
  const token = readCookie(request, 'strata_github_access');
  const graphToken = token || process.env.GITHUB_TOKEN;
  if (token) {
    const identityError = await requireGithubLogin(token, USER);
    if (identityError) return identityError;
  }

  const [profileResponse, reposResponse] = await Promise.all([
    fetch(`${API}/users/${USER}`, { headers: githubHeaders(), cache: 'no-store' }),
    fetch(token ? `${API}/user/repos?affiliation=owner&visibility=all&sort=updated&per_page=100` : `${API}/users/${USER}/repos?type=owner&sort=updated&per_page=100`, { headers: githubHeaders(token), cache: 'no-store' }),
  ]);
  if (!profileResponse.ok) return Response.json({ error: 'GitHub profile could not be loaded.' }, { status: profileResponse.status });
  if (!reposResponse.ok) return Response.json({ error: 'GitHub repositories could not be loaded.' }, { status: reposResponse.status });
  const profile = await profileResponse.json();
  const repos = await reposResponse.json();
  let pinned: Array<{
    id: string; name: string; full_name: string; description: string | null; html_url: string;
    stargazers_count?: number; forks_count?: number; language: string | null; updated_at?: string;
    private?: boolean; open_issues_count?: number;
  }> = [];
  let contributions: number | undefined;
  let contributionCalendar: {
    totalContributions: number;
    weeks: Array<{ firstDay: string; contributionDays: GraphContributionDay[] }>;
  } | undefined;
  if (graphToken) {
    const query = `query { user(login: "${USER}") { pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { id name description url stargazerCount forkCount isPrivate updatedAt primaryLanguage { name } issues(states: OPEN) { totalCount } } } } contributionsCollection { contributionCalendar { totalContributions weeks { firstDay contributionDays { date contributionCount weekday color } } } } } }`;
    const graphResponse = await fetch('https://api.github.com/graphql', {
      method: 'POST', headers: { ...githubHeaders(graphToken), 'Content-Type': 'application/json' }, body: JSON.stringify({ query }), cache: 'no-store',
    });
    if (graphResponse.ok) {
      const graph = await graphResponse.json().catch(() => ({})) as { data?: { user?: GraphUser | null } };
      const user = graph.data?.user;
      pinned = (user?.pinnedItems?.nodes ?? []).flatMap((repo) => {
        if (!repo || typeof repo.id !== 'string' || typeof repo.name !== 'string' || typeof repo.url !== 'string') return [];
        return [{
          id: repo.id,
          name: repo.name,
          full_name: `${USER}/${repo.name}`,
          description: repo.description ?? null,
          html_url: repo.url,
          ...(typeof repo.stargazerCount === 'number' ? { stargazers_count: repo.stargazerCount } : {}),
          ...(typeof repo.forkCount === 'number' ? { forks_count: repo.forkCount } : {}),
          language: repo.primaryLanguage?.name ?? null,
          ...(typeof repo.updatedAt === 'string' ? { updated_at: repo.updatedAt } : {}),
          ...(typeof repo.isPrivate === 'boolean' ? { private: repo.isPrivate } : {}),
          ...(typeof repo.issues?.totalCount === 'number' ? { open_issues_count: repo.issues.totalCount } : {}),
        }];
      });
      const calendar = user?.contributionsCollection?.contributionCalendar;
      if (calendar && typeof calendar.totalContributions === 'number' && Array.isArray(calendar.weeks)) {
        const weeks = calendar.weeks.flatMap((week) => {
          if (!week || typeof week.firstDay !== 'string' || !Array.isArray(week.contributionDays)) return [];
          const contributionDays = week.contributionDays.filter((day): day is GraphContributionDay => Boolean(
            day && typeof day.date === 'string' && typeof day.contributionCount === 'number'
            && typeof day.weekday === 'number' && typeof day.color === 'string',
          ));
          return [{ firstDay: week.firstDay, contributionDays }];
        });
        contributionCalendar = { totalContributions: calendar.totalContributions, weeks };
        contributions = calendar.totalContributions;
      }
    }
  }
  return Response.json({ profile, repos, pinned, contributions, contributionCalendar }, { headers: { 'Cache-Control': 'no-store' } });
}
