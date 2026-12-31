'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, ExternalLink, Globe2, LoaderCircle, Linkedin, ShieldCheck } from 'lucide-react';
import type { AppProps } from '../system/applications';

const PROFILE_URL = 'https://www.linkedin.com/in/ansh-kumar-85a753274/';
type LinkedInUser = { sub?: string; name?: string; given_name?: string; family_name?: string; picture?: string; email?: string; locale?: string };

export default function LinkedInApp(_props: AppProps) {
  const [profile, setProfile] = useState<LinkedInUser>();
  const [configured, setConfigured] = useState(false);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const statusResponse = await fetch('/api/social/status', { cache: 'no-store' });
        const status = await statusResponse.json();
        if (!active) return;
        setConfigured(Boolean(status.linkedinConfigured));
        setConnected(Boolean(status.linkedinConnected));
        if (status.linkedinConnected) {
          const response = await fetch('/api/social/linkedin', { cache: 'no-store' });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error ?? 'LinkedIn profile could not be loaded.');
          if (active) setProfile(data);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'LinkedIn data could not be loaded.');
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, []);

  const fullName = profile?.name || [profile?.given_name, profile?.family_name].filter(Boolean).join(' ') || 'LinkedIn member';
  if (loading) return <div className="flex h-full items-center justify-center gap-2 text-sm text-neutral-500"><LoaderCircle className="animate-spin" size={18} /> Checking approved LinkedIn access…</div>;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto bg-[#f5f6f8] text-neutral-900 dark:bg-[#111318] dark:text-neutral-100">
      <header className="flex items-center gap-3 border-b border-neutral-200/80 bg-white/80 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/70">
        <div className="flex size-9 items-center justify-center rounded-xl bg-[#0a66c2] text-white"><Linkedin size={19} /></div>
        <div className="min-w-0 flex-1"><div className="text-sm font-semibold">LinkedIn</div><div className="text-[11px] text-neutral-500">Professional profile</div></div>
        <a href={PROFILE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800">Open LinkedIn <ExternalLink size={13} /></a>
      </header>

      {error && <div role="alert" className="mx-4 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">{error}</div>}
      {profile ? <main className="mx-auto w-full max-w-3xl p-5">
        <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
          <div className="h-24 bg-gradient-to-r from-sky-700 via-blue-600 to-indigo-500" />
          <div className="px-5 pb-5"><div className="-mt-12 flex items-end gap-4"><div className="flex size-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-neutral-200 text-2xl font-semibold text-neutral-600 dark:border-neutral-900 dark:bg-neutral-700 dark:text-neutral-200">{profile.picture ? <img className="h-full w-full object-cover" src={profile.picture} alt={`${fullName} profile`} /> : fullName.slice(0, 1).toUpperCase()}</div><div className="min-w-0 pb-1"><h1 className="truncate text-xl font-semibold">{fullName}</h1><p className="mt-1 text-xs text-neutral-500">Profile details shared by LinkedIn with this app</p></div></div>
            {profile.email && <div className="mt-4 text-sm text-neutral-600 dark:text-neutral-300">{profile.email}</div>}
            {profile.locale && <div className="mt-1 inline-flex items-center gap-1 text-xs text-neutral-500"><Globe2 size={13} />Locale: {profile.locale}</div>}
          </div>
        </section>
        <section className="mt-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
          <div className="flex items-center gap-2 text-sm font-semibold"><BriefcaseBusiness size={16} /> Professional details</div>
          <p className="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-300">Headline and experience aren’t included in this app’s approved LinkedIn OpenID profile response. Strata only displays fields LinkedIn returns after you authorize access.</p>
          <a href={PROFILE_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0a66c2] px-3 py-2 text-xs font-semibold text-white hover:bg-[#004182]">View complete profile on LinkedIn <ArrowUpRight size={14} /></a>
        </section>
      </main> : <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-7 py-10 text-center">
        <div className="flex size-16 items-center justify-center rounded-[20px] bg-[#0a66c2] text-white shadow-lg"><Linkedin size={31} /></div>
        <h1 className="mt-5 text-xl font-semibold">Connect your LinkedIn account</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-neutral-600 dark:text-neutral-400">Strata can show the profile fields LinkedIn approves through OpenID Connect. Experience and headline fields require additional approved API access.</p>
        {configured ? <a href="/api/auth/linkedin" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0a66c2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#004182]">Continue with LinkedIn <ArrowUpRight size={16} /></a> : <div id="linkedin-oauth-setup" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs leading-5 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"><div className="flex items-center gap-2 font-semibold"><ShieldCheck size={15} /> OAuth setup needed</div><p className="mt-1">Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET on the server and register this callback URL:</p><code className="mt-2 block break-all rounded bg-black/5 p-2">/api/auth/linkedin/callback</code></div>}
        <a href={PROFILE_URL} target="_blank" rel="noopener noreferrer" className="mt-4 text-xs text-neutral-500 underline underline-offset-4">Open your LinkedIn profile externally</a>
      </main>}
    </div>
  );
}
