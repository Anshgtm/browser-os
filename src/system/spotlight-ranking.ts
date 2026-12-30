/** Ranking adapted from ThanasOS src/lib/spotlightIndex.ts (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
export interface SpotlightEntry {
  title: string;
  keywords: string;
  kind: 'app' | 'setting' | 'folder' | 'document';
}

const kindBoost: Record<SpotlightEntry['kind'], number> = {
  app: 8, setting: 6, folder: 5, document: 4,
};

export function searchSpotlight<T extends SpotlightEntry>(entries: T[], input: string): T[] {
  const query = input.trim().toLowerCase();
  if (!query) return [];
  const tokens = query.split(/\s+/).filter(Boolean);
  return entries.map((entry) => {
    let score = 0;
    const title = entry.title.toLowerCase();
    const keywords = entry.keywords.toLowerCase();
    if (title === query) score += 200;
    if (title.startsWith(query)) score += 100;
    if (title.includes(query)) score += 50;
    for (const token of tokens) {
      if (keywords.includes(token)) score += 10;
      if (title.includes(token)) score += 20;
    }
    return { entry, score: score ? score + kindBoost[entry.kind] : 0 };
  }).filter(({ score }) => score > 0)
    .sort((first, second) => second.score - first.score)
    .slice(0, 12)
    .map(({ entry }) => entry);
}
