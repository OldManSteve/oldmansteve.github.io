import type {
  ExperienceItem,
  ExpertiseGraphData,
  GraphEdge,
  GraphEntityNode,
  GraphSkillNode,
  PortfolioSubTab,
  PostItem,
  RepoItem,
  SkillCount,
  TagMatchMode,
  WorldMode,
} from '../types/content';
import { dedupeTags } from './sanitize';

export function getRepoAllTags(repo: RepoItem): string[] {
  return dedupeTags([
    ...(repo.language ? [repo.language] : []),
    ...repo.githubTopics,
    ...repo.customTags,
  ]);
}

export function matchesTags(
  itemTags: string[],
  selectedTags: string[],
  mode: TagMatchMode = 'any',
): boolean {
  if (selectedTags.length === 0) return true;
  const lowerSet = new Set(itemTags.map((t) => t.toLowerCase()));
  if (mode === 'all') {
    return selectedTags.every((t) => lowerSet.has(t.toLowerCase()));
  }
  return selectedTags.some((t) => lowerSet.has(t.toLowerCase()));
}

export function computeSkillCounts(
  data: {
    experiences: ExperienceItem[];
    repos: RepoItem[];
    posts: PostItem[];
  },
  includeHidden: boolean,
): SkillCount[] {
  const map = new Map<string, SkillCount>();

  const bump = (rawTag: string, bucket: 'work' | 'study' | 'repos' | 'posts') => {
    const clean = rawTag.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    let entry = map.get(key);
    if (!entry) {
      entry = { tag: clean, total: 0, work: 0, study: 0, repos: 0, posts: 0 };
      map.set(key, entry);
    }
    entry[bucket] += 1;
    entry.total += 1;
  };

  for (const exp of data.experiences) {
    if (!includeHidden && !exp.published) continue;
    for (const tag of dedupeTags(exp.tags)) {
      bump(tag, exp.kind === 'work' ? 'work' : 'study');
    }
  }

  for (const repo of data.repos) {
    if (!includeHidden && !repo.published) continue;
    for (const tag of getRepoAllTags(repo)) {
      bump(tag, 'repos');
    }
  }

  for (const post of data.posts) {
    if (post.world !== 'portfolio') continue;
    if (!includeHidden && !post.published) continue;
    for (const tag of dedupeTags(post.tags)) {
      bump(tag, 'posts');
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    return a.tag.localeCompare(b.tag);
  });
}

export interface ResumeSkillCategory {
  label: string;
  skills: string[];
}

function splitTopLevelCommas(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

/**
 * Parses `siteConfig.skillGroups` (e.g. `GCP (Cloud Run, Firestore)`) into normalized
 * canonical skill names per technical category (excluding Spoken Languages).
 */
export function parseResumeSkillGroups(
  skillGroups?: { label: string; items: string }[],
): ResumeSkillCategory[] {
  if (!skillGroups || skillGroups.length === 0) return [];
  const categories: ResumeSkillCategory[] = [];

  for (const group of skillGroups) {
    if (group.label.toLowerCase().includes('language')) continue;
    const expanded: string[] = [];
    for (const token of splitTopLevelCommas(group.items)) {
      const parenMatch = token.match(/^([^(]+)\(([^)]+)\)$/);
      if (parenMatch) {
        const parent = parenMatch[1].trim();
        const children = parenMatch[2]
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
        if (parent.toLowerCase() === 'azure') {
          for (const child of children) {
            expanded.push(`Azure ${child}`);
          }
        } else {
          expanded.push(parent);
          for (const child of children) {
            expanded.push(child);
          }
        }
      } else {
        expanded.push(token.replace(/OAuth\s*2\.0\/PKCE/i, 'OAuth 2.0 / PKCE'));
      }
    }
    categories.push({ label: group.label, skills: dedupeTags(expanded) });
  }
  return categories;
}

export function buildExpertiseGraph(
  data: {
    experiences: ExperienceItem[];
    repos: RepoItem[];
    posts: PostItem[];
  },
  includeHidden: boolean,
  maxSkills = 7,
  options?: { allowedSkillTags?: string[]; maxEntities?: number; compact?: boolean },
): ExpertiseGraphData {
  const allCounts = computeSkillCounts(data, includeHidden);
  const allowedSet = options?.allowedSkillTags
    ? new Set(options.allowedSkillTags.map((t) => t.toLowerCase()))
    : null;
  const filteredCounts = allowedSet
    ? allCounts.filter((c) => allowedSet.has(c.tag.toLowerCase()))
    : allCounts;
  const counts = Number.isFinite(maxSkills) ? filteredCounts.slice(0, maxSkills) : filteredCounts;
  const topSkillKeys = new Set(counts.map((c) => c.tag.toLowerCase()));

  const rawEntities: Omit<GraphEntityNode, 'x' | 'y'>[] = [];

  for (const exp of data.experiences) {
    if (!includeHidden && !exp.published) continue;
    const tags = dedupeTags(exp.tags);
    if (tags.some((t) => topSkillKeys.has(t.toLowerCase()))) {
      rawEntities.push({
        id: exp.id,
        kind: exp.kind,
        label: exp.title,
        sublabel: exp.organization,
        tags,
      });
    }
  }

  for (const repo of data.repos) {
    if (!includeHidden && !repo.published) continue;
    const tags = getRepoAllTags(repo);
    if (tags.some((t) => topSkillKeys.has(t.toLowerCase()))) {
      rawEntities.push({
        id: repo.id,
        kind: 'repo',
        label: repo.name,
        sublabel: `${repo.language || 'Repo'} · ★ ${repo.stars}`,
        tags,
      });
    }
  }

  for (const post of data.posts) {
    if (post.world !== 'portfolio') continue;
    if (!includeHidden && !post.published) continue;
    const tags = dedupeTags(post.tags);
    if (tags.some((t) => topSkillKeys.has(t.toLowerCase()))) {
      rawEntities.push({
        id: post.id,
        kind: 'post',
        label: post.title,
        sublabel: post.category,
        tags,
      });
    }
  }

  const maxEntities = options?.maxEntities ?? 9;
  const limitedEntities = Number.isFinite(maxEntities)
    ? rawEntities.slice(0, maxEntities)
    : rawEntities;
  const rows = Math.max(counts.length, limitedEntities.length, 4);
  const rowStep = options?.compact ? 30 : rows > 14 ? 32 : rows > 9 ? 36 : 44;
  const height = Math.max(260, rows * rowStep + 40);

  const skillGap = counts.length > 1 ? (height - 56) / (counts.length - 1) : 0;
  const skills: GraphSkillNode[] = counts.map((c, idx) => ({
    tag: c.tag,
    count: c.total,
    x: 112,
    y: counts.length === 1 ? height / 2 : 28 + idx * skillGap,
  }));

  const entityGap =
    limitedEntities.length > 1 ? (height - 56) / (limitedEntities.length - 1) : 0;
  const entities: GraphEntityNode[] = limitedEntities.map((e, idx) => ({
    ...e,
    x: 472,
    y: limitedEntities.length === 1 ? height / 2 : 28 + idx * entityGap,
  }));

  const edges: GraphEdge[] = [];
  for (const s of skills) {
    const sKey = s.tag.toLowerCase();
    for (const e of entities) {
      if (e.tags.some((t) => t.toLowerCase() === sKey)) {
        edges.push({
          id: `${s.tag}__${e.id}`,
          skillTag: s.tag,
          entityId: e.id,
          x1: s.x + 76,
          y1: s.y,
          x2: e.x - 16,
          y2: e.y,
        });
      }
    }
  }

  return { skills, entities, edges, height };
}

export interface ParsedUrlState {
  world: WorldMode;
  portfolioTab: PortfolioSubTab;
  lifeTab: string | null;
  tags: string[];
  matchMode: TagMatchMode;
}

export function parseUrlState(search: string): ParsedUrlState {
  const params = new URLSearchParams(search);
  const worldParam = params.get('world');
  const world: WorldMode = worldParam === 'life' ? 'life' : 'portfolio';

  const tabParam = params.get('tab');
  const validPortfolioTabs: PortfolioSubTab[] = ['overview', 'experience', 'projects', 'blog'];
  const portfolioTab: PortfolioSubTab =
    tabParam && validPortfolioTabs.includes(tabParam as PortfolioSubTab)
      ? (tabParam as PortfolioSubTab)
      : 'overview';

  const lifeTab = world === 'life' ? tabParam : null;

  const tagsParam = params.get('tags') || '';
  const tags = dedupeTags(tagsParam.split(',').filter(Boolean));
  const matchMode: TagMatchMode = params.get('match') === 'all' ? 'all' : 'any';

  return { world, portfolioTab, lifeTab, tags, matchMode };
}

export function buildShareableUrl(state: {
  world: WorldMode;
  tab: string;
  tags: string[];
  matchMode: TagMatchMode;
}): string {
  const url = new URL(window.location.href);
  const existingView = url.searchParams.get('view');
  url.search = '';
  if (state.world === 'life') {
    url.searchParams.set('world', 'life');
    if (state.tab) url.searchParams.set('tab', state.tab);
  } else {
    if (state.tab && state.tab !== 'overview') {
      url.searchParams.set('tab', state.tab);
      if (state.tab === 'experience' && existingView === 'map') {
        url.searchParams.set('view', 'map');
      }
    }
    if (state.tags.length > 0) {
      url.searchParams.set('tags', state.tags.join(','));
      if (state.matchMode === 'all') {
        url.searchParams.set('match', 'all');
      }
    }
  }
  return url.toString();
}
