import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_DATA } from '../data/seedData';
import { fetchGithubPublicRepos, mergeGithubRepos } from '../services/github';
import {
  isStudioAvailable,
  loadPortfolioContent,
  saveStudioContent,
} from '../services/studio';
import type {
  ExperienceItem,
  PortfolioData,
  PortfolioSubTab,
  PostItem,
  RepoItem,
  SiteConfig,
  TabItem,
  TagMatchMode,
  ThemeMode,
  WorldMode,
} from '../types/content';
import { reorderById, sortByOrder } from '../utils/reorder';
import { buildShareableUrl, parseUrlState } from '../utils/skillGraph';

const THEME_STORAGE_KEY = 'obsidian_bento_theme_v1';

interface PortfolioContextValue {
  data: PortfolioData;
  loading: boolean;
  isStudioMode: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  saveErrorMessage: string | null;
  previewAsVisitor: boolean;
  canEdit: boolean;
  world: WorldMode;
  theme: ThemeMode;
  portfolioTab: PortfolioSubTab;
  lifeTab: string;
  selectedTags: string[];
  tagMatchMode: TagMatchMode;
  toastMessage: string | null;
  syncingRepos: boolean;

  setWorld: (w: WorldMode) => void;
  toggleTheme: () => void;
  setPortfolioTab: (tab: PortfolioSubTab) => void;
  setLifeTab: (slug: string) => void;
  toggleTag: (tag: string) => void;
  clearTags: () => void;
  setTagMatchMode: (mode: TagMatchMode) => void;
  copyFilteredLink: () => Promise<void>;

  setPreviewAsVisitor: (v: boolean) => void;
  showToast: (msg: string) => void;

  updateSiteConfig: (cfg: SiteConfig) => Promise<void>;
  saveTab: (tab: TabItem) => Promise<void>;
  deleteTab: (id: string) => Promise<void>;
  saveExperience: (exp: ExperienceItem) => Promise<void>;
  deleteExperience: (id: string) => Promise<void>;
  saveRepo: (repo: RepoItem) => Promise<void>;
  deleteRepo: (id: string) => Promise<void>;
  savePost: (post: PostItem) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  reorderTabs: (draggedId: string, targetId: string) => Promise<void>;
  reorderTabsByIds: (orderedIds: string[]) => Promise<void>;
  reorderExperiences: (draggedId: string, targetId: string) => Promise<void>;
  reorderRepos: (draggedId: string, targetId: string) => Promise<void>;
  reorderPosts: (draggedId: string, targetId: string) => Promise<void>;
  syncGithubRepos: (usernameOverride?: string) => Promise<void>;
  exportBackupJson: () => void;
  resetToSeedData: () => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const initialUrl = useMemo(() => parseUrlState(window.location.search), []);

  const [data, setData] = useState<PortfolioData>(SEED_DATA);
  const [loading, setLoading] = useState<boolean>(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [previewAsVisitor, setPreviewAsVisitor] = useState<boolean>(false);

  const [world, setWorldState] = useState<WorldMode>(initialUrl.world);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : SEED_DATA.siteConfig.defaultTheme;
  });
  const [portfolioTab, setPortfolioTabState] = useState<PortfolioSubTab>(initialUrl.portfolioTab);
  const [lifeTab, setLifeTabState] = useState<string>(
    initialUrl.lifeTab || SEED_DATA.tabs[0]?.slug || 'recipes',
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(initialUrl.tags);
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>(initialUrl.matchMode);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [syncingRepos, setSyncingRepos] = useState<boolean>(false);

  const dataRef = useRef<PortfolioData>(data);
  const autoSyncedUserRef = useRef<string | null>(null);

  const isStudioMode = isStudioAvailable;
  const canEdit = isStudioMode && !previewAsVisitor;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const commitChange = useCallback(
    async (updater: (prev: PortfolioData) => PortfolioData, successToast?: string) => {
      const next = updater(dataRef.current);
      dataRef.current = next;
      setData(next);

      if (isStudioMode) {
        setSaveStatus('saving');
        setSaveErrorMessage(null);
        try {
          await saveStudioContent(next);
          setSaveStatus('saved');
          if (successToast) showToast(successToast);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to write content.json';
          setSaveStatus('error');
          setSaveErrorMessage(msg);
          showToast(msg);
        }
      } else if (successToast) {
        showToast(successToast);
      }
    },
    [isStudioMode, showToast],
  );

  // Load initial content from Local Studio (dev) or static ./content.json (prod),
  // and in Studio Mode automatically sync public GitHub repos as hidden drafts so
  // new repos appear greyed-out ready for editing.
  useEffect(() => {
    let active = true;
    void loadPortfolioContent().then(async ({ data: loaded }) => {
      if (!active) return;
      dataRef.current = loaded;
      setData(loaded);
      setLoading(false);

      const targetUser = loaded.siteConfig.githubUsername.trim();
      if (!isStudioMode || !targetUser || autoSyncedUserRef.current === targetUser.toLowerCase()) {
        return;
      }
      autoSyncedUserRef.current = targetUser.toLowerCase();

      try {
        setSyncingRepos(true);
        const fetched = await fetchGithubPublicRepos(targetUser, true);
        if (!active) return;
        const preview = mergeGithubRepos(dataRef.current.repos, fetched);
        if (preview.hasChanges) {
          await commitChange(
            (prev) => ({ ...prev, repos: mergeGithubRepos(prev.repos, fetched).merged }),
            preview.newCount > 0
              ? `Auto-synced @${targetUser}: ${preview.newCount} new hidden repo(s) ready to edit.`
              : undefined,
          );
        }
      } catch {
        // Silent fallback on offline/rate-limited background auto-sync; manual button shows errors.
      } finally {
        if (active) setSyncingRepos(false);
      }
    });
    return () => {
      active = false;
    };
  }, [commitChange, isStudioMode]);

  // Derive effective world, portfolioTab & lifeTab cleanly during render
  const effectiveWorld: WorldMode =
    !canEdit && !data.siteConfig.beyondWorkEnabled && world === 'life' ? 'portfolio' : world;

  const effectivePortfolioTab: PortfolioSubTab =
    !canEdit && portfolioTab === 'projects' && data.siteConfig.showFeaturedProjects === false
      ? 'overview'
      : !canEdit && portfolioTab === 'blog' && data.siteConfig.showFeaturedPosts === false
        ? 'overview'
        : portfolioTab;

  const visibleLifeTabs = canEdit ? data.tabs : data.tabs.filter((t) => t.enabled);
  const effectiveLifeTab =
    visibleLifeTabs.length > 0 && !visibleLifeTabs.some((t) => t.slug === lifeTab)
      ? visibleLifeTabs[0].slug
      : lifeTab;

  // Apply theme & world attributes + Tailwind .dark class to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-world', effectiveWorld);
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [effectiveWorld, theme]);

  // Update document title dynamically
  useEffect(() => {
    const suffix = effectiveWorld === 'life' ? 'Beyond Work' : 'Portfolio';
    document.title = `${data.siteConfig.displayName} — ${suffix}`;
  }, [data.siteConfig.displayName, effectiveWorld]);

  // Keep URL query params cleanly synced for shareable ?tags=AI,Python links
  useEffect(() => {
    const nextUrl = buildShareableUrl({
      world: effectiveWorld,
      tab: effectiveWorld === 'life' ? effectiveLifeTab : effectivePortfolioTab,
      tags: selectedTags,
      matchMode: tagMatchMode,
    });
    window.history.replaceState(null, '', nextUrl);
  }, [effectiveWorld, effectivePortfolioTab, effectiveLifeTab, selectedTags, tagMatchMode]);

  // Ctrl/Cmd + Shift + E shortcut is handled directly inside PortfolioNavigation.

  const setWorld = useCallback(
    (w: WorldMode) => {
      if (w === 'life' && !canEdit && !data.siteConfig.beyondWorkEnabled) return;
      setWorldState(w);
    },
    [canEdit, data.siteConfig.beyondWorkEnabled],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setPortfolioTab = useCallback((tab: PortfolioSubTab) => {
    setWorldState('portfolio');
    setPortfolioTabState(tab);
  }, []);

  const setLifeTab = useCallback((slug: string) => {
    setWorldState('life');
    setLifeTabState(slug);
  }, []);

  const toggleTag = useCallback((tag: string) => {
    setSelectedTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === tag.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      }
      return [...prev, tag];
    });
  }, []);

  const clearTags = useCallback(() => setSelectedTags([]), []);

  const copyFilteredLink = useCallback(async () => {
    const url = buildShareableUrl({
      world: effectiveWorld,
      tab: effectiveWorld === 'life' ? effectiveLifeTab : effectivePortfolioTab,
      tags: selectedTags,
      matchMode: tagMatchMode,
    });
    try {
      await navigator.clipboard.writeText(url);
      showToast('Copied shareable filtered link to clipboard!');
    } catch {
      showToast('Shareable URL is ready in your address bar.');
    }
  }, [effectiveWorld, effectiveLifeTab, effectivePortfolioTab, selectedTags, tagMatchMode, showToast]);

  const syncGithubRepos = useCallback(
    async (usernameOverride?: string) => {
      const targetUser = (usernameOverride ?? dataRef.current.siteConfig.githubUsername).trim();
      setSyncingRepos(true);
      try {
        const fetched = await fetchGithubPublicRepos(targetUser, true);
        const preview = mergeGithubRepos(dataRef.current.repos, fetched);
        await commitChange(
          (prev) => ({ ...prev, repos: mergeGithubRepos(prev.repos, fetched).merged }),
          preview.newCount > 0
            ? `Synced @${targetUser}: ${preview.newCount} new hidden repo(s) added (greyed out until enabled).`
            : `Synced @${targetUser}: ${fetched.length} public repo(s) up to date.`,
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'GitHub sync failed.');
      } finally {
        setSyncingRepos(false);
      }
    },
    [commitChange, showToast],
  );

  const updateSiteConfig = useCallback(
    async (cfg: SiteConfig) => {
      const prevUser = dataRef.current.siteConfig.githubUsername.trim().toLowerCase();
      const nextUser = cfg.githubUsername.trim();
      await commitChange((prev) => ({ ...prev, siteConfig: cfg }), 'Saved to public/content.json');
      if (isStudioMode && nextUser && nextUser.toLowerCase() !== prevUser) {
        autoSyncedUserRef.current = nextUser.toLowerCase();
        void syncGithubRepos(nextUser);
      }
    },
    [commitChange, isStudioMode, syncGithubRepos],
  );

  const saveTab = useCallback(
    async (tab: TabItem) => {
      await commitChange((prev) => {
        const exists = prev.tabs.some((t) => t.id === tab.id);
        const tabs = exists
          ? prev.tabs.map((t) => (t.id === tab.id ? tab : t))
          : [...prev.tabs, tab];
        return { ...prev, tabs: tabs.sort((a, b) => a.order - b.order) };
      }, `Saved tab "${tab.label}"`);
    },
    [commitChange],
  );

  const deleteTab = useCallback(
    async (id: string) => {
      await commitChange(
        (prev) => ({ ...prev, tabs: prev.tabs.filter((t) => t.id !== id) }),
        'Tab removed.',
      );
    },
    [commitChange],
  );

  const saveExperience = useCallback(
    async (exp: ExperienceItem) => {
      await commitChange((prev) => {
        const exists = prev.experiences.some((e) => e.id === exp.id);
        const experiences = exists
          ? prev.experiences.map((e) => (e.id === exp.id ? exp : e))
          : [exp, ...prev.experiences];
        return { ...prev, experiences: experiences.sort((a, b) => a.order - b.order) };
      }, `Saved "${exp.title}"`);
    },
    [commitChange],
  );

  const deleteExperience = useCallback(
    async (id: string) => {
      await commitChange(
        (prev) => ({ ...prev, experiences: prev.experiences.filter((e) => e.id !== id) }),
        'Experience entry deleted.',
      );
    },
    [commitChange],
  );

  const saveRepo = useCallback(
    async (repo: RepoItem) => {
      await commitChange((prev) => {
        const exists = prev.repos.some((r) => r.id === repo.id);
        const repos = exists
          ? prev.repos.map((r) => (r.id === repo.id ? repo : r))
          : [repo, ...prev.repos];
        return { ...prev, repos };
      }, `Updated "${repo.name}"`);
    },
    [commitChange],
  );

  const deleteRepo = useCallback(
    async (id: string) => {
      await commitChange(
        (prev) => ({ ...prev, repos: prev.repos.filter((r) => r.id !== id) }),
        'Repository removed.',
      );
    },
    [commitChange],
  );

  const savePost = useCallback(
    async (post: PostItem) => {
      await commitChange(
        (prev) => {
          const exists = prev.posts.some((p) => p.id === post.id);
          let persisted = post;
          if (!exists && typeof post.order !== 'number') {
            const minOrder = prev.posts.reduce(
              (min, p) => (typeof p.order === 'number' ? Math.min(min, p.order) : min),
              1,
            );
            persisted = { ...post, order: minOrder - 1 };
          }
          const posts = exists
            ? prev.posts.map((p) => (p.id === post.id ? persisted : p))
            : [persisted, ...prev.posts];
          return {
            ...prev,
            posts: sortByOrder(posts, (a, b) => b.createdAt.localeCompare(a.createdAt)),
          };
        },
        post.published ? `Published "${post.title}" to content.json` : `Saved private draft "${post.title}"`,
      );
    },
    [commitChange],
  );

  const deletePost = useCallback(
    async (id: string) => {
      await commitChange(
        (prev) => ({ ...prev, posts: prev.posts.filter((p) => p.id !== id) }),
        'Post deleted.',
      );
    },
    [commitChange],
  );

  const reorderTabs = useCallback(
    async (draggedId: string, targetId: string) => {
      await commitChange((prev) => ({
        ...prev,
        tabs: reorderById(prev.tabs, draggedId, targetId).items,
      }));
    },
    [commitChange],
  );

  const reorderTabsByIds = useCallback(
    async (orderedIds: string[]) => {
      await commitChange((prev) => {
        const byId = new Map(prev.tabs.map((t) => [t.id, t]));
        const nextTabs: TabItem[] = [];
        for (const id of orderedIds) {
          const found = byId.get(id);
          if (found) {
            nextTabs.push(found);
            byId.delete(id);
          }
        }
        for (const remaining of byId.values()) {
          nextTabs.push(remaining);
        }
        return {
          ...prev,
          tabs: nextTabs.map((t, idx) => ({ ...t, order: idx + 1 })),
        };
      });
    },
    [commitChange],
  );

  const reorderExperiences = useCallback(
    async (draggedId: string, targetId: string) => {
      await commitChange((prev) => ({
        ...prev,
        experiences: reorderById(prev.experiences, draggedId, targetId).items,
      }));
    },
    [commitChange],
  );

  const reorderRepos = useCallback(
    async (draggedId: string, targetId: string) => {
      await commitChange((prev) => ({
        ...prev,
        repos: reorderById(prev.repos, draggedId, targetId).items,
      }));
    },
    [commitChange],
  );

  const reorderPosts = useCallback(
    async (draggedId: string, targetId: string) => {
      await commitChange((prev) => ({
        ...prev,
        posts: reorderById(prev.posts, draggedId, targetId).items,
      }));
    },
    [commitChange],
  );

  const exportBackupJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(dataRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported full JSON backup.');
  }, [showToast]);

  const resetToSeedData = useCallback(async () => {
    await commitChange(() => SEED_DATA, 'Reset to starter seed data.');
  }, [commitChange]);

  const value: PortfolioContextValue = {
    data,
    loading,
    isStudioMode,
    saveStatus,
    saveErrorMessage,
    previewAsVisitor,
    canEdit,
    world: effectiveWorld,
    theme,
    portfolioTab: effectivePortfolioTab,
    lifeTab: effectiveLifeTab,
    selectedTags,
    tagMatchMode,
    toastMessage,
    syncingRepos,
    setWorld,
    toggleTheme,
    setPortfolioTab,
    setLifeTab,
    toggleTag,
    clearTags,
    setTagMatchMode,
    copyFilteredLink,
    setPreviewAsVisitor,
    showToast,
    updateSiteConfig,
    saveTab,
    deleteTab,
    saveExperience,
    deleteExperience,
    saveRepo,
    deleteRepo,
    savePost,
    deletePost,
    reorderTabs,
    reorderTabsByIds,
    reorderExperiences,
    reorderRepos,
    reorderPosts,
    syncGithubRepos,
    exportBackupJson,
    resetToSeedData,
  };

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
