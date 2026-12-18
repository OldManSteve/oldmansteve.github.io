import type { PortfolioData } from '../types/content.ts';

/**
 * Produces the strictly public-safe snapshot written to `public/content.json`.
 * Strips all unpublished drafts, hidden GitHub repos, hidden work/study entries,
 * disabled personal tabs, and (when Beyond Work is toggled off) all Beyond Work
 * tabs and posts so private/hidden content is never committed to a public repo.
 */
export function buildPublicSnapshot(full: PortfolioData): PortfolioData {
  const beyondWorkOn = full.siteConfig.beyondWorkEnabled;
  const reposOn = full.siteConfig.showFeaturedProjects !== false;
  const postsOn = full.siteConfig.showFeaturedPosts !== false;

  const tabs = beyondWorkOn ? full.tabs.filter((t) => t.enabled) : [];
  const enabledTabSlugs = new Set(tabs.map((t) => t.slug));

  const experiences = full.experiences.filter((e) => e.published);
  const repos = reposOn ? full.repos.filter((r) => r.published) : [];
  const posts = full.posts.filter((p) => {
    if (!p.published) return false;
    if (p.world === 'life') {
      return beyondWorkOn && enabledTabSlugs.has(p.tabSlug);
    }
    return postsOn;
  });

  return {
    siteConfig: full.siteConfig,
    tabs,
    experiences,
    repos,
    posts,
  };
}
