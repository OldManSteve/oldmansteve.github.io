import type { RepoItem } from '../types/content';
import { sortByOrder } from '../utils/reorder';
import { dedupeTags } from '../utils/sanitize';

export interface RawGithubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics?: string[];
  fork: boolean;
  archived: boolean;
  updated_at: string;
}

export async function fetchGithubPublicRepos(
  username: string,
  includeForks = true,
): Promise<RawGithubRepo[]> {
  const cleanUser = username.trim();
  if (!cleanUser) {
    throw new Error('Set your GitHub username in Profile & Resume settings first.');
  }

  const endpoint = `https://api.github.com/users/${encodeURIComponent(cleanUser)}/repos?per_page=100&sort=updated`;
  const response = await fetch(endpoint, {
    headers: { Accept: 'application/vnd.github+json' },
  });

  if (response.status === 404) {
    throw new Error(`GitHub user "${cleanUser}" was not found.`);
  }
  if (response.status === 403) {
    throw new Error('GitHub API rate limit reached (60 req/hr). Try again in a few minutes.');
  }
  if (!response.ok) {
    throw new Error(`GitHub API error (${response.status}).`);
  }

  const raw = (await response.json()) as RawGithubRepo[];
  return raw.filter((repo) => {
    if (repo.archived) return false;
    if (!includeForks && repo.fork) return false;
    return true;
  });
}

/**
 * Merges freshly fetched GitHub repos non-destructively into existing catalog.
 * - Brand-new repos default to `published: false` so they wait in the Owner Curated Inbox.
 * - Previously synced repos keep customTags, coverImage, blocks, pinned, and published state intact.
 */
export function mergeGithubRepos(
  existing: RepoItem[],
  fetched: RawGithubRepo[],
): {
  merged: RepoItem[];
  newCount: number;
  hasChanges: boolean;
  newlyAdded: RepoItem[];
  updatedExisting: RepoItem[];
} {
  const byId = new Map<string, RepoItem>();
  for (const r of existing) {
    byId.set(r.id, r);
  }

  const newlyAdded: RepoItem[] = [];
  const updatedExisting: RepoItem[] = [];
  let metadataChanged = false;

  for (const raw of fetched) {
    const repoId = `gh-${raw.id}`;
    const prev = byId.get(repoId) || existing.find((r) => r.fullName.toLowerCase() === raw.full_name.toLowerCase());
    const cleanTopics = dedupeTags(raw.topics || []);
    const updatedDate = (raw.updated_at || '').slice(0, 10) || new Date().toISOString().slice(0, 10);

    if (prev) {
      const updated: RepoItem = {
        ...prev,
        name: raw.name,
        fullName: raw.full_name,
        description: prev.description || raw.description || 'No description provided on GitHub.',
        htmlUrl: raw.html_url,
        homepage: prev.homepage || raw.homepage || '',
        language: raw.language || prev.language || '',
        stars: raw.stargazers_count,
        forks: raw.forks_count,
        githubTopics: cleanTopics,
        updatedAt: updatedDate,
      };
      if (
        updated.name !== prev.name ||
        updated.fullName !== prev.fullName ||
        updated.description !== prev.description ||
        updated.htmlUrl !== prev.htmlUrl ||
        updated.homepage !== prev.homepage ||
        updated.language !== prev.language ||
        updated.stars !== prev.stars ||
        updated.forks !== prev.forks ||
        updated.updatedAt !== prev.updatedAt ||
        updated.githubTopics.join('|') !== prev.githubTopics.join('|')
      ) {
        metadataChanged = true;
      }
      byId.set(prev.id, updated);
      updatedExisting.push(updated);
    } else {
      const created: RepoItem = {
        id: repoId,
        name: raw.name,
        fullName: raw.full_name,
        description: raw.description?.trim() || 'Repository synced from GitHub.',
        htmlUrl: raw.html_url,
        homepage: raw.homepage || '',
        language: raw.language || '',
        stars: raw.stargazers_count,
        forks: raw.forks_count,
        githubTopics: cleanTopics,
        customTags: [],
        coverImage: '',
        blocks: [],
        pinned: false,
        published: false,
        updatedAt: updatedDate,
      };
      byId.set(created.id, created);
      newlyAdded.push(created);
    }
  }

  const merged = sortByOrder(Array.from(byId.values()), (a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (b.stars !== a.stars) return b.stars - a.stars;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  return {
    merged,
    newCount: newlyAdded.length,
    hasChanges: newlyAdded.length > 0 || metadataChanged,
    newlyAdded,
    updatedExisting,
  };
}
