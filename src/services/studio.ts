import { SEED_DATA } from '../data/seedData';
import type { PortfolioData } from '../types/content';
import { sortByOrder } from '../utils/reorder';

export const isStudioAvailable = Boolean(import.meta.env.DEV);

function normalizeData(raw: Partial<PortfolioData>): PortfolioData {
  const siteConfig = {
    ...SEED_DATA.siteConfig,
    ...(raw.siteConfig || {}),
    id: 'main' as const,
  };
  const tabs = sortByOrder(Array.isArray(raw.tabs) ? raw.tabs : SEED_DATA.tabs, (a, b) =>
    a.label.localeCompare(b.label),
  );
  const experiences = sortByOrder(
    Array.isArray(raw.experiences) ? raw.experiences : SEED_DATA.experiences,
    (a, b) => a.title.localeCompare(b.title),
  );
  const repos = sortByOrder(Array.isArray(raw.repos) ? raw.repos : SEED_DATA.repos, (a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.stars - a.stars;
  });
  const posts = sortByOrder(Array.isArray(raw.posts) ? raw.posts : SEED_DATA.posts, (a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  return { siteConfig, tabs, experiences, repos, posts };
}

export async function loadPortfolioContent(): Promise<{ data: PortfolioData; source: string }> {
  if (isStudioAvailable) {
    try {
      const res = await fetch('/__studio/load', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; source?: string; data?: Partial<PortfolioData> };
        if (json.ok && json.data) {
          return { data: normalizeData(json.data), source: json.source || '.studio-drafts.json' };
        }
      }
    } catch {
      // Fall through to static content.json or seed data
    }
  }

  try {
    const res = await fetch('./content.json', { cache: 'no-cache' });
    if (res.ok) {
      const json = (await res.json()) as Partial<PortfolioData>;
      return { data: normalizeData(json), source: 'public/content.json' };
    }
  } catch {
    // Fall back cleanly to built-in seed data
  }

  return { data: SEED_DATA, source: 'seed' };
}

export async function saveStudioContent(data: PortfolioData): Promise<boolean> {
  if (!isStudioAvailable) return false;
  const res = await fetch('/__studio/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Failed to save content (${res.status}).`);
  }
  return true;
}

export async function uploadStudioImage(
  dataUrl: string,
  hint?: string,
): Promise<{ path: string; sizeKB: number } | null> {
  if (!isStudioAvailable) return null;
  try {
    const res = await fetch('/__studio/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, hint }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; path?: string; sizeKB?: number };
    if (json.ok && json.path) {
      return { path: json.path, sizeKB: json.sizeKB || 0 };
    }
    return null;
  } catch {
    return null;
  }
}
