import { describe, expect, it } from 'vitest';
import { SEED_DATA } from '../../data/seedData';
import { mergeGithubRepos, type RawGithubRepo } from '../../services/github';
import { buildPublicSnapshot } from '../publicSnapshot';
import { reorderById, sortByOrder } from '../reorder';
import { parseInlineMarkdown, safeUrl } from '../sanitize';
import {
  buildExpertiseGraph,
  computeSkillCounts,
  matchesTags,
  parseResumeSkillGroups,
} from '../skillGraph';

describe('XSS & URL Sanitization (sanitize.ts)', () => {
  it('allows safe HTTPS, mailto, relative paths, and validated WebP data URIs', () => {
    expect(safeUrl('https://github.com/OldManSteve')).toBe('https://github.com/OldManSteve');
    expect(safeUrl('mailto:benjaminliew10@gmail.com')).toBe('mailto:benjaminliew10@gmail.com');
    expect(safeUrl('./resume.pdf')).toBe('./resume.pdf');
    expect(safeUrl('data:image/webp;base64,UklGRh4AAABXRUJQ', true)).toBe(
      'data:image/webp;base64,UklGRh4AAABXRUJQ',
    );
  });

  it('blocks javascript:, svg data URIs, HTML data URIs, and protocol-relative URLs', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('JAVASCRIPT:alert(1)')).toBeNull();
    expect(safeUrl('data:text/html,<script>alert(1)</script>', true)).toBeNull();
    expect(safeUrl('data:image/svg+xml;base64,PHN2Zz4=', true)).toBeNull();
    expect(safeUrl('//evil.example.com/payload.js')).toBeNull();
    expect(safeUrl('data:image/webp;base64,UklGRh4=', false)).toBeNull();
  });

  it('parses inline markdown tokens safely and neutralizes malicious links', () => {
    const tokens = parseInlineMarkdown(
      'Use **strict** `rules` with [Docs](https://example.com) and [Bad](javascript:alert(1)).',
    );
    expect(tokens.some((t) => t.type === 'bold' && t.value === 'strict')).toBe(true);
    expect(tokens.some((t) => t.type === 'code' && t.value === 'rules')).toBe(true);
    expect(
      tokens.some((t) => t.type === 'link' && t.label === 'Docs' && t.href === 'https://example.com/'),
    ).toBe(true);
    expect(tokens.some((t) => t.type === 'link' && t.label === 'Bad')).toBe(false);
    expect(tokens.some((t) => t.type === 'text' && t.value === 'Bad')).toBe(true);
  });
});

describe('Cross-Entity Skill Lens & Visual Expertise Graph (skillGraph.ts)', () => {
  it('computes accurate cross-section skill counts and excludes hidden drafts for visitors', () => {
    const visitorCounts = computeSkillCounts(SEED_DATA, false);
    const ownerCounts = computeSkillCounts(SEED_DATA, true);

    const gcpCount = visitorCounts.find((c) => c.tag === 'GCP');
    expect(gcpCount).toBeDefined();
    expect(gcpCount!.work).toBeGreaterThanOrEqual(1);
    expect(gcpCount!.study).toBeGreaterThanOrEqual(1);
    expect(gcpCount!.posts).toBeGreaterThanOrEqual(1);
    // All OldManSteve repos start hidden by default so visitors see 0 repo counts until published
    expect(gcpCount!.repos).toBe(0);

    // Hidden OldManSteve repo has language 'Jupyter Notebook' — must NOT leak to visitor skill counts
    expect(visitorCounts.some((c) => c.tag === 'Jupyter Notebook')).toBe(false);
    expect(ownerCounts.some((c) => c.tag === 'Jupyter Notebook')).toBe(true);
  });

  it('includes published repos in visitor skill counts once toggled visible', () => {
    const withPublishedRepo = {
      ...SEED_DATA,
      repos: SEED_DATA.repos.map((r) =>
        r.name === 'breakout_G6' ? { ...r, published: true, customTags: ['AI'] } : r,
      ),
    };
    const visitorCounts = computeSkillCounts(withPublishedRepo, false);
    const aiCount = visitorCounts.find((c) => c.tag === 'AI');
    expect(aiCount).toBeDefined();
    expect(aiCount!.repos).toBe(1);
  });

  it('supports case-insensitive ANY (OR) and ALL (AND) multi-tag filtering', () => {
    expect(matchesTags(['AI', 'Python', 'Cloud'], ['ai', 'rust'], 'any')).toBe(true);
    expect(matchesTags(['AI', 'Python', 'Cloud'], ['ai', 'rust'], 'all')).toBe(false);
    expect(matchesTags(['AI', 'Python', 'Cloud'], ['ai', 'python'], 'all')).toBe(true);
    expect(matchesTags(['AI'], [], 'all')).toBe(true);
  });

  it('builds a connected SVG expertise graph from real portfolio data', () => {
    const graph = buildExpertiseGraph(SEED_DATA, false, Number.POSITIVE_INFINITY, {
      maxEntities: Number.POSITIVE_INFINITY,
    });
    expect(graph.skills.length).toBeGreaterThanOrEqual(20);
    expect(graph.entities.length).toBeGreaterThan(0);
    expect(graph.edges.length).toBeGreaterThan(0);
    expect(graph.height).toBeGreaterThanOrEqual(260);
  });

  it('parses all 4 technical resume skill groups exhaustively (excluding spoken languages)', () => {
    const categories = parseResumeSkillGroups(SEED_DATA.siteConfig.skillGroups);
    expect(categories.map((c) => c.label)).toEqual([
      'Cloud & Infra',
      'AI & Automation',
      'Programming & Frameworks',
      'Security & Compliance',
    ]);
    const all = categories.flatMap((c) => c.skills);
    expect(all).toHaveLength(41);
    expect(all).toContain('GCP');
    expect(all).toContain('Cloud Run');
    expect(all).toContain('Azure OpenAI');
    expect(all).toContain('Azure AI Search');
    expect(all).toContain('OAuth 2.0 / PKCE');
    expect(all).toContain('UiPath');
    expect(all).toContain('REST APIs');
    expect(all).toContain('Burp Suite');
  });
});

describe('Curated GitHub Repo Inbox Sync (github.ts)', () => {
  it('lands newly discovered repos as unpublished drafts while preserving curated overrides', () => {
    const existing = [
      {
        ...SEED_DATA.repos[0],
        id: 'gh-101',
        fullName: 'OldManSteve/existing-repo',
        customTags: ['Architecture', 'Favorite'],
        coverImage: './assets/project-ai-agent.jpg',
        published: true,
        pinned: true,
      },
    ];

    const fetched: RawGithubRepo[] = [
      {
        id: 101,
        name: 'existing-repo',
        full_name: 'OldManSteve/existing-repo',
        description: 'Updated upstream desc',
        html_url: 'https://github.com/OldManSteve/existing-repo',
        homepage: null,
        language: 'Python',
        stargazers_count: 999,
        forks_count: 50,
        topics: ['ai', 'agents'],
        fork: false,
        archived: false,
        updated_at: '2026-11-28T00:00:00Z',
      },
      {
        id: 202,
        name: 'brand-new-wip',
        full_name: 'OldManSteve/brand-new-wip',
        description: 'WIP experiment',
        html_url: 'https://github.com/OldManSteve/brand-new-wip',
        homepage: null,
        language: 'Rust',
        stargazers_count: 3,
        forks_count: 0,
        topics: ['systems'],
        fork: false,
        archived: false,
        updated_at: '2026-11-28T01:00:00Z',
      },
    ];

    const { merged, newCount, hasChanges } = mergeGithubRepos(existing, fetched);
    expect(newCount).toBe(1);
    expect(hasChanges).toBe(true);
    expect(merged).toHaveLength(2);

    const updated = merged.find((r) => r.id === 'gh-101')!;
    expect(updated.stars).toBe(999);
    expect(updated.published).toBe(true);
    expect(updated.pinned).toBe(true);
    expect(updated.customTags).toEqual(['Architecture', 'Favorite']);
    expect(updated.coverImage).toBe('./assets/project-ai-agent.jpg');

    const inboxItem = merged.find((r) => r.id === 'gh-202')!;
    expect(inboxItem.published).toBe(false);
    expect(inboxItem.language).toBe('Rust');

    // Second sync with identical payload reports zero changes (avoids disk churn)
    const second = mergeGithubRepos(merged, fetched);
    expect(second.newCount).toBe(0);
    expect(second.hasChanges).toBe(false);
  });
});

describe('Real Portfolio Seed Data Integrity', () => {
  it('uses Benjamin real profile links, keeps synced OldManSteve repos hidden, and contains zero placeholder posts', () => {
    expect(SEED_DATA.siteConfig.displayName).toBe('Benjamin Liew');
    expect(SEED_DATA.siteConfig.githubUsername).toBe('OldManSteve');
    expect(SEED_DATA.siteConfig.linkedinUrl).toBe('https://www.linkedin.com/in/benjamin-liew-jing-de/');
    expect(SEED_DATA.repos.length).toBeGreaterThanOrEqual(5);
    expect(SEED_DATA.repos.every((r) => !r.published)).toBe(true);
    expect(SEED_DATA.posts.filter((p) => p.world === 'life')).toHaveLength(0);
    expect(SEED_DATA.posts.every((p) => p.world === 'portfolio' && p.published)).toBe(true);

    const serialized = JSON.stringify(SEED_DATA);
    expect(serialized).not.toContain('9368');
    expect(serialized).not.toContain('AWAF');
    expect(serialized).not.toContain('In Progress');
    expect(serialized).toContain('Associate Google Workspace Administrator (2026)');
  });
});

describe('Drag-to-Reorder Utility (reorder.ts)', () => {
  it('reorders items forward & backward and re-indexes order sequentially', () => {
    const initial = [
      { id: 'a', order: 1 },
      { id: 'b', order: 2 },
      { id: 'c', order: 3 },
      { id: 'd', order: 4 },
    ];

    const backward = reorderById(initial, 'd', 'b');
    expect(backward.items.map((i) => i.id)).toEqual(['a', 'd', 'b', 'c']);
    expect(backward.items.map((i) => i.order)).toEqual([1, 2, 3, 4]);
    expect(backward.changed.map((i) => i.id)).toEqual(['d', 'b', 'c']);

    const forward = reorderById(initial, 'a', 'c');
    expect(forward.items.map((i) => i.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(forward.items.map((i) => i.order)).toEqual([1, 2, 3, 4]);

    const noop = reorderById(initial, 'b', 'b');
    expect(noop.changed).toHaveLength(0);
  });

  it('sorts items by explicit order first and falls back cleanly for unordered items', () => {
    const list = [
      { id: 'unordered-old', score: 10 },
      { id: 'ordered-2', order: 2, score: 1 },
      { id: 'ordered-1', order: 1, score: 0 },
      { id: 'unordered-top', score: 99 },
    ];
    const sorted = sortByOrder(list, (a, b) => b.score - a.score);
    expect(sorted.map((x) => x.id)).toEqual([
      'ordered-1',
      'ordered-2',
      'unordered-top',
      'unordered-old',
    ]);
  });
});

describe('Public Snapshot Privacy Filter (publicSnapshot.ts)', () => {
  it('strips unpublished posts, hidden repos, hidden experiences, and disabled tabs', () => {
    const dirty = {
      ...SEED_DATA,
      siteConfig: { ...SEED_DATA.siteConfig, beyondWorkEnabled: true, showFeaturedPosts: true, showFeaturedProjects: true },
      tabs: SEED_DATA.tabs.map((t) =>
        t.slug === 'games' ? { ...t, enabled: false } : t,
      ),
      experiences: SEED_DATA.experiences.map((e, idx) =>
        idx === 0 ? { ...e, published: false } : e,
      ),
      posts: [
        ...SEED_DATA.posts.map((p) =>
          p.id === 'post-uwb-ml-classification' ? { ...p, published: false } : p,
        ),
        {
          id: 'fixture-game-post',
          world: 'life' as const,
          tabSlug: 'games',
          category: 'Game Log',
          title: 'Fixture Game',
          subtitle: 'Should be stripped when games tab is disabled',
          coverImage: '',
          tags: [],
          blocks: [],
          featured: false,
          published: true,
          createdAt: '2026-01-01',
          updatedAt: '2026-01-01',
        },
      ],
    };

    const pub = buildPublicSnapshot(dirty);
    expect(pub.repos).toHaveLength(0);
    expect(pub.experiences.every((e) => e.published)).toBe(true);
    expect(pub.posts.some((p) => p.id === 'post-uwb-ml-classification')).toBe(false);
    // Disabled 'games' tab and its posts must both be stripped
    expect(pub.tabs.some((t) => t.slug === 'games')).toBe(false);
    expect(pub.posts.some((p) => p.tabSlug === 'games')).toBe(false);
  });

  it('strips repos, portfolio posts, and Beyond Work when their master flags are false', () => {
    const pub = buildPublicSnapshot(SEED_DATA);
    expect(pub.tabs).toHaveLength(0);
    expect(pub.repos).toHaveLength(0);
    expect(pub.posts).toHaveLength(0);
    expect(pub.experiences).toHaveLength(6);

    const withPostsEnabled = buildPublicSnapshot({
      ...SEED_DATA,
      siteConfig: { ...SEED_DATA.siteConfig, showFeaturedPosts: true },
    });
    expect(withPostsEnabled.posts.some((p) => p.world === 'portfolio')).toBe(true);
    expect(withPostsEnabled.posts.some((p) => p.world === 'life')).toBe(false);
  });
});
