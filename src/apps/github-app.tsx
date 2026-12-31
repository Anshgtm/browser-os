'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, CircleDot, Code2, GitFork, LoaderCircle, RefreshCw, Search, Star, X } from 'lucide-react';
import { SiGithub, SiC, SiCplusplus, SiCss, SiHtml5, SiJavascript, SiPython, SiTypescript } from 'react-icons/si';
import type { IconType } from 'react-icons';
import type { AppProps } from '../system/applications';

type Repo = {
  id: number | string; name: string; full_name: string; description: string | null; html_url: string;
  stargazers_count: number; forks_count: number; language: string | null; updated_at: string;
  private: boolean; open_issues_count: number;
};
type Profile = {
  login: string; name: string | null; avatar_url: string; bio: string | null; company: string | null;
  location: string | null; blog: string | null; public_repos: number; followers: number; following: number;
  html_url: string; created_at: string;
};
type ContributionDay = { date: string; contributionCount: number; weekday: number };
type ContributionCalendar = { totalContributions: number; weeks: Array<{ firstDay: string; contributionDays: ContributionDay[] }> };
type RepoDetail = { repository: Repo; languages: Record<string, number>; issues: Array<{ number: number; title: string; html_url: string; state: string; user: { login: string } }>; starred: boolean; authenticated: boolean };

const panel = 'rounded-xl border border-[#30363d] bg-[#11161e] text-[#e6edf3]';
const button = 'inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800';
const languageIcons: Record<string, { Icon: IconType; color: string }> = {
  TypeScript: { Icon: SiTypescript, color: '#3178c6' }, JavaScript: { Icon: SiJavascript, color: '#f7df1e' },
  Python: { Icon: SiPython, color: '#ffd343' }, HTML: { Icon: SiHtml5, color: '#e34f26' },
  CSS: { Icon: SiCss, color: '#639' }, C: { Icon: SiC, color: '#a8b9cc' },
  'C++': { Icon: SiCplusplus, color: '#659ad2' },
};
const screenshotPinnedRepositories = ['RepoMentor', 'browser-os', 'AI-Video-Assistant', 'RAG-MODEL', 'Real-Time-Chatsystem', 'task-manager'];

async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${response.status})`);
  return data as T;
}

function formatDate(value: string, includeDay = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    ...(includeDay ? { day: 'numeric' } : {}),
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function GitHubApp(_props: AppProps) {
  const [profile, setProfile] = useState<Profile>();
  const [repos, setRepos] = useState<Repo[]>([]);
  const [pinned, setPinned] = useState<Repo[]>([]);
  const [contributions, setContributions] = useState<number>();
  const [contributionCalendar, setContributionCalendar] = useState<ContributionCalendar>();
  const [connected, setConnected] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [repoSearch, setRepoSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Repo[]>();
  const [repositoryType, setRepositoryType] = useState<'all' | 'public' | 'private'>('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [repositorySort, setRepositorySort] = useState<'updated' | 'stars' | 'name'>('updated');
  const [selected, setSelected] = useState<RepoDetail>();
  const [detailLoading, setDetailLoading] = useState(false);
  const [issueTitle, setIssueTitle] = useState('');
  const [issueBody, setIssueBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeSection, setActiveSection] = useState<'overview' | 'repositories'>('overview');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, status] = await Promise.all([
        fetch('/api/social/github', { cache: 'no-store' }).then((response) => readJson<{ profile: Profile; repos: Repo[]; pinned?: Repo[]; contributions?: number; contributionCalendar?: ContributionCalendar }>(response)),
        fetch('/api/social/status', { cache: 'no-store' }).then((response) => readJson<{ githubConnected: boolean; githubConfigured: boolean }>(response)),
      ]);
      setProfile(data.profile);
      setRepos(data.repos);
      setPinned(data.pinned ?? []);
      setContributions(data.contributions);
      setContributionCalendar(data.contributionCalendar);
      setConnected(status.githubConnected);
      setConfigured(status.githubConfigured);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'GitHub data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const languageOptions = useMemo(() => [...new Set((searchResults ?? repos).map((repo) => repo.language).filter((language): language is string => Boolean(language)))].sort(), [repos, searchResults]);
  const screenshotPinned = useMemo(() => screenshotPinnedRepositories.flatMap((name) => {
    const repository = [...pinned, ...repos].find((repo) => repo.name.toLowerCase() === name.toLowerCase());
    return repository ? [repository] : [];
  }), [pinned, repos]);
  const visibleRepos = useMemo(() => {
    const source = searchResults ?? (repoSearch ? repos.filter((repo) => `${repo.name} ${repo.description ?? ''} ${repo.language ?? ''}`.toLowerCase().includes(repoSearch.toLowerCase())) : repos);
    return [...source]
      .filter((repo) => repositoryType === 'all' || (repositoryType === 'private' ? repo.private : !repo.private))
      .filter((repo) => languageFilter === 'all' || repo.language === languageFilter)
      .sort((a, b) => repositorySort === 'stars' ? b.stargazers_count - a.stargazers_count : repositorySort === 'name' ? a.name.localeCompare(b.name) : new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  }, [languageFilter, repoSearch, repos, repositorySort, repositoryType, searchResults]);

  async function searchRepos(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (!value) { setRepoSearch(''); setSearchResults(undefined); return; }
    setBusy(true); setError('');
    try {
      const data = await fetch(`/api/social/github/search?q=${encodeURIComponent(value)}`, { cache: 'no-store' }).then((response) => readJson<{ items: Repo[] }>(response));
      setSearchResults(data.items);
      setRepoSearch(value);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Search failed.'); }
    finally { setBusy(false); }
  }

  async function openRepository(repo: Repo) {
    setSelected(undefined); setDetailLoading(true); setError('');
    try {
      const detail = await fetch(`/api/social/github/repository?owner=${encodeURIComponent(repo.full_name.split('/')[0])}&repo=${encodeURIComponent(repo.name)}`, { cache: 'no-store' }).then((response) => readJson<RepoDetail>(response));
      setSelected(detail); window.setTimeout(() => document.getElementById('repository-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Repository could not be opened.'); }
    finally { setDetailLoading(false); }
  }

  async function toggleStar() {
    if (!selected) return;
    if (!connected) return;
    setBusy(true); setError('');
    try {
      const url = `/api/social/github/star?owner=${encodeURIComponent(selected.repository.full_name.split('/')[0])}&repo=${encodeURIComponent(selected.repository.name)}`;
      const response = await fetch(url, { method: selected.starred ? 'DELETE' : 'PUT' });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error ?? 'Star could not be updated.');
      setSelected({ ...selected, starred: !selected.starred, repository: { ...selected.repository, stargazers_count: selected.repository.stargazers_count + (selected.starred ? -1 : 1) } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Star could not be updated.'); }
    finally { setBusy(false); }
  }

  async function createIssue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/social/github/repository?owner=${encodeURIComponent(selected.repository.full_name.split('/')[0])}&repo=${encodeURIComponent(selected.repository.name)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: issueTitle, body: issueBody }),
      });
      const issue = await readJson<{ number: number; title: string; html_url: string; state: string; user: { login: string } }>(response);
      setSelected({ ...selected, issues: [issue, ...selected.issues] });
      setIssueTitle(''); setIssueBody(''); setNotice(`Issue #${issue.number} created.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Issue could not be created.'); }
    finally { setBusy(false); }
  }

  async function closeIssue(issueNumber: number) {
    if (!selected) return;
    setBusy(true); setError('');
    try {
      const response = await fetch(`/api/social/github/repository?owner=${encodeURIComponent(selected.repository.full_name.split('/')[0])}&repo=${encodeURIComponent(selected.repository.name)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ issueNumber }),
      });
      await readJson<unknown>(response);
      setSelected({ ...selected, issues: selected.issues.filter((issue) => issue.number !== issueNumber) });
      setNotice(`Issue #${issueNumber} closed.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Issue could not be closed.'); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="flex h-full items-center justify-center gap-2 text-sm text-neutral-500"><LoaderCircle className="animate-spin" size={18} /> Loading GitHub profile…</div>;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden dark bg-[#0d1117] text-[#e6edf3]">
      <header className="flex shrink-0 items-center gap-3 border-b border-[#30363d] bg-[#0d1117] px-6 py-2">
        <div className="flex size-9 items-center justify-center rounded-xl border border-black/5 bg-white/80 text-neutral-800 shadow-sm dark:border-white/10 dark:bg-white/10 dark:text-white"><SiGithub size={22} /></div>
        <div className="min-w-0 flex-1"><div className="text-sm font-semibold">GitHub</div><div className="text-[11px] text-neutral-500">Profile · repositories · activity</div></div>
        <button className={button} onClick={() => void refresh()} aria-label="Refresh GitHub data"><RefreshCw size={14} /> Refresh</button>
      </header>

      {error && <div role="alert" className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">{error}</div>}
      {notice && <div role="status" className="mx-4 mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">{notice}</div>}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-x-8 gap-y-0 px-6 pb-8 lg:grid-cols-[minmax(210px,300px)_minmax(0,1fr)]">
          <nav aria-label="GitHub profile sections" className="sticky top-0 z-10 -mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-black/10 bg-white/75 px-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#191b20]/85 lg:col-span-2">
            <SectionTab icon={<BookOpen size={15} />} label="Overview" active={activeSection === 'overview'} onClick={() => { setActiveSection('overview'); }} />
            <SectionTab label="Repositories" count={profile?.public_repos} active={activeSection === 'repositories'} onClick={() => { setActiveSection('repositories'); }} />
            {profile && <SectionTab label="Projects" href={`${profile.html_url}?tab=projects`} />}
            {profile && <SectionTab label="Packages" href={`${profile.html_url}?tab=packages`} />}
            {profile && <SectionTab label="Stars" href={`${profile.html_url}?tab=stars`} />}
          </nav>
          {profile && <aside id="profile-overview" className="mb-4 space-y-4 scroll-mt-14 lg:sticky lg:top-14 lg:mb-0 lg:self-start">
            <section className="px-1 pb-4">
              <img className="aspect-square w-full max-w-[300px] rounded-full border border-[#30363d] bg-[#161b22] object-cover" src={profile.avatar_url} alt={`${profile.login} avatar`} />
              <h1 className="mt-5 truncate text-2xl font-semibold tracking-tight">{profile.name || profile.login}</h1><p className="text-base text-neutral-500">{profile.login}</p>
              {profile.bio && <p className="mt-3 text-sm leading-5 text-neutral-600 dark:text-neutral-300">{profile.bio}</p>}
              <a href={profile.html_url} target="_blank" rel="noreferrer" className={`${button} mt-4 w-full justify-center bg-white/75 dark:bg-white/5`}>Open on GitHub <ArrowUpRight size={13} /></a>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs"><span><b>{profile.followers.toLocaleString()}</b> <span className="text-neutral-500">followers</span></span><span><b>{profile.following.toLocaleString()}</b> <span className="text-neutral-500">following</span></span></div>
              {(profile.company || profile.location || profile.blog) && <div className="mt-4 space-y-2 border-t border-black/5 pt-3 text-xs text-neutral-500 dark:border-white/10">{profile.company && <div>{profile.company}</div>}{profile.location && <div>{profile.location}</div>}{profile.blog && <a href={profile.blog.startsWith('http') ? profile.blog : `https://${profile.blog}`} target="_blank" rel="noreferrer" className="block truncate text-blue-600 hover:underline dark:text-blue-400">{profile.blog}</a>}</div>}
              <div className="mt-3 text-xs text-neutral-500">Joined {formatDate(profile.created_at)}</div>
            </section>
            <section className="border-t border-[#30363d] px-1 pt-4"><h2 className="text-xs font-semibold">Profile stats</h2><div className="mt-3 grid grid-cols-2 gap-2"><Metric label="Repositories" value={profile.public_repos} /><Metric label="Followers" value={profile.followers} /><Metric label="Following" value={profile.following} /><Metric label="Contributions" value={contributionCalendar?.totalContributions ?? contributions ?? 'Unavailable'} /></div></section>
          </aside>}

          <main className="min-w-0 space-y-5">
            {activeSection === 'overview' && <section className={`${panel} overflow-hidden`}>
              <div className="border-b border-[#30363d] px-5 py-3 text-xs text-[#8b949e]">{profile?.login} / Profile</div>
              <div className="px-6 py-8 sm:px-8">
                <h2 className="border-b border-[#30363d] pb-3 text-xl font-semibold">{profile?.name || profile?.login}</h2>
                <p className="mt-4 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-[#c9d1d9]">{profile?.bio || 'No profile bio provided.'}</p>
                <div className="mt-7 border-b border-[#30363d] pb-3 text-lg font-semibold">Languages</div>
                <div className="mt-4 flex flex-wrap gap-3">{languageOptions.length ? languageOptions.map((language) => {
                  const logo = languageIcons[language];
                  return <span key={language} title={language} className="flex items-center gap-2 rounded-xl bg-[#202733] px-3 py-2 text-xs font-medium text-[#c9d1d9]">{logo ? <logo.Icon size={27} color={logo.color} aria-hidden="true" /> : <Code2 size={24} aria-hidden="true" />}{language}</span>;
                }) : <span className="text-xs text-[#8b949e]">No repository languages available.</span>}</div>
              </div>
            </section>
            }
            {activeSection === 'overview' && <section id="contributions" className={`${panel} scroll-mt-14 p-4`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-sm font-semibold">Contributions</h2><p className="mt-0.5 text-[11px] text-neutral-500">{contributionCalendar ? `${contributionCalendar.totalContributions.toLocaleString()} contributions in the last year` : contributions !== undefined ? `${contributions.toLocaleString()} contributions` : 'Contribution activity from your GitHub account'}</p></div></div>
              {contributionCalendar?.weeks?.length ? <ContributionHeatmap calendar={contributionCalendar} /> : <div className="rounded-xl border border-dashed border-neutral-700 px-4 py-5 text-center text-xs text-neutral-400">
                {connected ? 'GitHub did not return contribution activity. Try refreshing.' : configured ? <>Connect your GitHub account to load contribution activity.<div className="mt-3"><a className={button} href="/api/auth/github">Connect GitHub</a></div></> : 'GitHub sign-in needs to be configured on the server before contribution activity can be loaded.'}
              </div>}
            </section>

            }
            {activeSection === 'overview' && <section id="pinned-repositories" className={`${panel} scroll-mt-14 p-4`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Pinned repositories</h2><span className="text-[10px] text-neutral-500">Selection from your screenshot</span></div>
              {screenshotPinned.length ? <div className="grid gap-3 md:grid-cols-2">{screenshotPinned.map((repo) => <RepoCard key={repo.id} repo={repo} onOpen={() => void openRepository(repo)} />)}</div>
                : <p className="text-xs text-neutral-500">The repositories from your screenshot are not currently available.</p>}
              {screenshotPinned.length > 0 && screenshotPinned.length < screenshotPinnedRepositories.length && <p className="mt-3 text-xs text-neutral-500">Some repositories from your screenshot are not currently accessible.</p>}
            </section>

            }
            {activeSection === 'repositories' && <section id="repositories" className={`${panel} scroll-mt-14 overflow-hidden`}>
              <div className="space-y-3 border-b border-black/5 px-4 py-3 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Repositories <span className="font-normal text-neutral-500">{visibleRepos.length}</span></h2><p className="mt-0.5 text-[10px] text-neutral-500">Your repositories, details, languages, stars and issues</p></div>
                  <form className="flex gap-1.5" onSubmit={(event) => void searchRepos(event)}><label className="flex items-center gap-2 rounded-lg border border-black/10 bg-white/70 px-2.5 backdrop-blur dark:border-white/10 dark:bg-white/5"><Search size={14} className="text-neutral-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a repository…" className="w-36 bg-transparent py-2 text-xs outline-none sm:w-48" /></label><button className={button} disabled={busy}>Search</button>{(repoSearch || searchResults) && <button type="button" className={button} onClick={() => { setQuery(''); setRepoSearch(''); setSearchResults(undefined); }}>Clear</button>}</form>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select aria-label="Repository visibility" value={repositoryType} onChange={(event) => setRepositoryType(event.target.value as typeof repositoryType)} className="rounded-lg border border-black/10 bg-white/70 px-2.5 py-2 text-[11px] outline-none backdrop-blur dark:border-white/10 dark:bg-white/5"><option value="all">Type · All</option><option value="public">Public</option><option value="private">Private</option></select>
                  <select aria-label="Repository language" value={languageFilter} onChange={(event) => setLanguageFilter(event.target.value)} className="rounded-lg border border-black/10 bg-white/70 px-2.5 py-2 text-[11px] outline-none backdrop-blur dark:border-white/10 dark:bg-white/5"><option value="all">Language · All</option>{languageOptions.map((language) => <option key={language} value={language}>{language}</option>)}</select>
                  <select aria-label="Sort repositories" value={repositorySort} onChange={(event) => setRepositorySort(event.target.value as typeof repositorySort)} className="rounded-lg border border-black/10 bg-white/70 px-2.5 py-2 text-[11px] outline-none backdrop-blur dark:border-white/10 dark:bg-white/5"><option value="updated">Recently updated</option><option value="stars">Most stars</option><option value="name">Name</option></select>
                </div>
              </div>
              {detailLoading && <div className="px-4 py-3 text-xs text-neutral-500">Loading repository details…</div>}
              <div className="divide-y divide-neutral-100 dark:divide-neutral-800">{visibleRepos.length ? visibleRepos.map((repo) => <RepositoryRow key={repo.id} repo={repo} onOpen={() => void openRepository(repo)} selected={selected?.repository.id === repo.id} />) : <p className="p-6 text-center text-sm text-neutral-500">No repositories match this search.</p>}</div>
            </section>

            }
            {selected && <section id="repository-details" className={`${panel} p-4`}>
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold"><a href={selected.repository.html_url} target="_blank" rel="noreferrer" className="hover:underline">{selected.repository.full_name} <ArrowUpRight className="inline" size={14} /></a></h2><p className="mt-1 text-xs text-neutral-500">{selected.repository.description || 'No description provided.'}</p></div><div className="flex gap-2">{connected ? <button className={button} onClick={() => void toggleStar()} disabled={busy}><Star size={13} fill={selected.starred ? 'currentColor' : 'none'} />{selected.starred ? 'Starred' : 'Star'} · {selected.repository.stargazers_count}</button> : <a href={selected.repository.html_url} target="_blank" rel="noreferrer" className={button}><Star size={13} />Star on GitHub</a>}<button className={button} onClick={() => setSelected(undefined)} aria-label="Close repository details"><X size={14} /> Close</button></div></div>
              <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-neutral-500"><span>{selected.repository.language ?? 'No primary language'}</span><span><GitFork className="mr-1 inline" size={12} />{selected.repository.forks_count} forks</span><span><CircleDot className="mr-1 inline" size={12} />{selected.repository.open_issues_count} open issues</span><span>{selected.repository.private ? 'Private' : 'Public'}</span></div>
              <div className="mt-3 flex flex-wrap gap-2">{Object.entries(selected.languages).map(([language, bytes]) => <span key={language} className="rounded-full bg-neutral-100 px-2.5 py-1 text-[10px] dark:bg-neutral-800">{language} <span className="text-neutral-500">{Math.round(bytes / Math.max(1, Object.values(selected.languages).reduce((a, b) => a + b, 0)) * 100)}%</span></span>)}</div>
              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_0.9fr]"><section><h3 className="text-xs font-semibold">Open issues</h3><div className="mt-2 space-y-2">{selected.issues.length ? selected.issues.map((issue) => <div key={issue.number} className="flex items-center gap-2 rounded-lg border border-neutral-100 p-2.5 text-xs dark:border-neutral-800"><a href={issue.html_url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 hover:underline"><span className="block truncate font-medium">#{issue.number} {issue.title}</span><span className="mt-1 block text-neutral-500">opened by {issue.user.login}</span></a>{connected && <button type="button" disabled={busy} onClick={() => void closeIssue(issue.number)} className={button}><Check size={12} /> Close</button>}</div>) : <p className="py-3 text-xs text-neutral-500">No open issues.</p>}</div></section>
                {connected && <section><h3 className="text-xs font-semibold">Create an issue</h3><form className="mt-2 space-y-2" onSubmit={(event) => void createIssue(event)}><input required maxLength={200} value={issueTitle} onChange={(event) => setIssueTitle(event.target.value)} placeholder="Issue title" className="w-full rounded-lg border border-neutral-200 bg-transparent px-3 py-2 text-xs outline-none focus:border-blue-500 dark:border-neutral-700" /><textarea maxLength={6000} value={issueBody} onChange={(event) => setIssueBody(event.target.value)} placeholder="Add details (optional)" rows={3} className="w-full resize-y rounded-lg border border-neutral-200 bg-transparent px-3 py-2 text-xs outline-none focus:border-blue-500 dark:border-neutral-700" /><button disabled={busy} className="rounded-lg bg-neutral-900 px-3 py-2 text-xs font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900">Create issue</button></form></section>}
              </div>
            </section>}
          </main>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) { return <div className="rounded-xl bg-[#161b22] px-3 py-2"><div className="text-sm font-semibold">{typeof value === 'number' ? value.toLocaleString() : value}</div><div className="text-[10px] text-neutral-500">{label}</div></div>; }
function SectionTab({ icon, label, count, active = false, onClick, href }: { icon?: React.ReactNode; label: string; count?: number; active?: boolean; onClick?: () => void; href?: string }) {
  const className = `flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs transition ${active ? 'border-orange-500 font-semibold text-neutral-900 dark:text-white' : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-200'}`;
  const contents = <>{icon}{label}{count !== undefined && <span className="rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] dark:bg-white/10">{count}</span>}</>;
  return href ? <a className={className} href={href} target="_blank" rel="noreferrer">{contents}</a> : <button type="button" className={className} onClick={onClick}>{contents}</button>;
}
function RepoCard({ repo, onOpen }: { repo: Repo; onOpen: () => void }) {
  return <button type="button" onClick={onOpen} className={`${panel} min-w-0 p-3 text-left transition hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md dark:hover:border-neutral-600`}>
    <div className="flex items-center gap-2"><Code2 size={14} className="shrink-0 text-neutral-500" /><span className="truncate text-xs font-semibold">{repo.name}</span>{repo.private && <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[9px] text-neutral-500 dark:bg-neutral-800">Private</span>}</div>
    <p className="mt-2 line-clamp-2 min-h-8 text-[11px] leading-4 text-neutral-500">{repo.description || 'No description provided.'}</p>
    <div className="mt-3 flex items-center gap-3 text-[10px] text-neutral-500"><span className="flex items-center gap-1">{repo.language && languageIcons[repo.language] ? (() => { const Icon = languageIcons[repo.language!].Icon; return <Icon size={13} color={languageIcons[repo.language!].color} aria-hidden="true" />; })() : <Code2 size={13} />}{repo.language || 'No language'}</span><span><Star className="mr-1 inline" size={11} />{repo.stargazers_count}</span><span><GitFork className="mr-1 inline" size={11} />{repo.forks_count}</span><span className="ml-auto">Updated {formatDate(repo.updated_at, true)}</span></div>
  </button>;
}

function RepositoryRow({ repo, onOpen, selected }: { repo: Repo; onOpen: () => void; selected: boolean }) {
  const logo = repo.language ? languageIcons[repo.language] : undefined;
  return <button type="button" onClick={onOpen} aria-pressed={selected} className="flex w-full items-start gap-4 px-5 py-6 text-left transition hover:bg-[#161b22] aria-pressed:bg-[#162332]">
    <span className="flex min-w-0 flex-1 flex-col gap-3">
      <span className="flex items-center gap-2"><span className="text-lg font-semibold text-[#58a6ff] hover:underline">{repo.name}</span><span className="rounded-full border border-[#30363d] px-2 py-0.5 text-[10px] text-[#8b949e]">{repo.private ? 'Private' : 'Public'}</span></span>
      {repo.description && <span className="max-w-2xl text-xs leading-5 text-[#8b949e]">{repo.description}</span>}
      <span className="flex flex-wrap items-center gap-4 text-xs text-[#8b949e]">{repo.language && <span className="flex items-center gap-1.5">{logo ? <logo.Icon size={14} color={logo.color} aria-hidden="true" /> : <Code2 size={14} aria-hidden="true" />}{repo.language}</span>}{repo.stargazers_count > 0 && <span><Star className="mr-1 inline" size={13} />{repo.stargazers_count}</span>}{repo.forks_count > 0 && <span><GitFork className="mr-1 inline" size={13} />{repo.forks_count}</span>}<span>Updated {formatDate(repo.updated_at, true)}</span></span>
    </span>
    <span className="flex shrink-0 items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs text-[#c9d1d9]"><BookOpen size={13} /> View</span>
  </button>;
}

function ContributionHeatmap({ calendar }: { calendar: ContributionCalendar }) {
  const colors = ['bg-neutral-100 dark:bg-neutral-800', 'bg-emerald-200 dark:bg-emerald-950', 'bg-emerald-400 dark:bg-emerald-800', 'bg-emerald-600 dark:bg-emerald-600', 'bg-emerald-800 dark:bg-emerald-400'];
  const days = calendar.weeks.flatMap((week) => week.contributionDays);
  const max = Math.max(1, ...days.map((day) => day.contributionCount));
  return <div>
    <div className="overflow-x-auto pb-1" role="img" aria-label={`${calendar.totalContributions} contributions during the last year`}>
      <div className="flex min-w-max gap-2">
        <div className="mt-[17px] grid h-[88px] grid-rows-7 gap-y-[3px] text-[9px] text-neutral-400"><span>Sun</span><span /><span>Tue</span><span /><span>Thu</span><span /><span>Sat</span></div>
        <div>
          <div className="mb-1 grid gap-x-[3px] text-[9px] text-neutral-500" style={{ gridTemplateColumns: `repeat(${calendar.weeks.length}, 10px)` }}>{calendar.weeks.map((week, index) => {
            const date = new Date(`${week.firstDay}T00:00:00Z`);
            const label = date.getUTCDate() <= 7 ? new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(date) : '';
            return <span key={`${week.firstDay}-${index}`} className="overflow-visible">{label}</span>;
          })}</div>
          <div className="grid min-w-max grid-flow-col gap-x-[3px]" style={{ gridTemplateColumns: `repeat(${calendar.weeks.length}, 10px)` }}>
            {calendar.weeks.map((week, weekIndex) => <div key={weekIndex} className="grid grid-rows-7 gap-y-[3px]">{week.contributionDays.map((day) => {
              const bucket = day.contributionCount === 0 ? 0 : Math.min(4, Math.ceil((day.contributionCount / max) * 4));
              return <span key={day.date} className={`size-[10px] rounded-[3px] ${colors[bucket]}`} title={`${day.contributionCount} contributions on ${day.date}`} />;
            })}</div>)}
          </div>
        </div>
      </div>
    </div>
    <div className="mt-2 flex items-center justify-between text-[10px] text-neutral-500"><span>Less</span><div className="flex gap-[3px]">{colors.map((color) => <span key={color} className={`size-2.5 rounded-[2px] ${color}`} />)}</div><span>More</span></div>
  </div>;
}
