'use client';

import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { useState } from 'react';

const REPO_MENTOR_URL = 'https://repomentor-nu.vercel.app/';

export default function MyApplication() {
  const [reload, setReload] = useState(0);

  return <div className="flex h-full min-h-0 flex-col bg-[#f5f5f7] text-[#202124] dark:bg-[#1c1d21] dark:text-white">
    <div className="flex shrink-0 items-center gap-3 border-b border-black/10 px-4 py-2 dark:border-white/10">
      <span className="min-w-0 flex-1 truncate text-xs text-neutral-500">RepoMentor</span>
      <button type="button" onClick={() => setReload((current) => current + 1)} aria-label="Reload RepoMentor" className="rounded-md p-2 hover:bg-black/5 dark:hover:bg-white/10"><RefreshCw size={15} /></button>
      <a href={REPO_MENTOR_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400">Open in browser <ArrowUpRight size={14} /></a>
    </div>
    <iframe key={reload} title="RepoMentor" src={REPO_MENTOR_URL} className="min-h-0 w-full flex-1 border-0 bg-white" />
  </div>;
}
