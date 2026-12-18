import { useCallback, useMemo } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type { PortfolioSubTab, TabItem } from '../types/content';
import type { BeyondWorkTab, PortfolioViewId, WorldId } from '../types/navigation';
import { safeUrl } from '../utils/sanitize';
import { BeyondWorkIcon } from './navigation/BeyondWorkIcon';
import { PortfolioNavigation } from './navigation/PortfolioNavigation';

const SUBTAB_TO_VIEW: Record<PortfolioSubTab, PortfolioViewId> = {
  overview: 'gallery',
  experience: 'career-journal',
  projects: 'repos',
  blog: 'notes',
};

const VIEW_TO_SUBTAB: Record<PortfolioViewId, PortfolioSubTab> = {
  gallery: 'overview',
  'career-journal': 'experience',
  repos: 'projects',
  notes: 'blog',
};

export function TabIcon({ icon, size = 14 }: { icon: TabItem['icon']; size?: number }) {
  return (
    <span style={{ display: 'inline-flex', width: size, height: size }}>
      <BeyondWorkIcon icon={icon} className="w-full h-full" />
    </span>
  );
}

interface NavbarProps {
  onOpenTabManager: () => void;
}

export function Navbar({ onOpenTabManager }: NavbarProps) {
  const {
    data,
    isStudioMode,
    saveStatus,
    saveErrorMessage,
    previewAsVisitor,
    world,
    theme,
    portfolioTab,
    lifeTab,
    setWorld,
    toggleTheme,
    setPortfolioTab,
    setLifeTab,
    setPreviewAsVisitor,
    updateSiteConfig,
    saveTab,
    reorderTabsByIds,
    exportBackupJson,
    resetToSeedData,
  } = usePortfolio();

  const identity = useMemo(
    () => ({
      name: data.siteConfig.displayName,
      handle: data.siteConfig.brandHandle,
      location: data.siteConfig.location,
    }),
    [data.siteConfig.displayName, data.siteConfig.brandHandle, data.siteConfig.location],
  );

  const beyondWorkTabs: BeyondWorkTab[] = useMemo(
    () =>
      data.tabs.map((tab) => ({
        id: tab.id,
        label: tab.label,
        icon: tab.icon,
        visible: tab.enabled,
        description: tab.description,
      })),
    [data.tabs],
  );

  const activeWorld: WorldId = world === 'life' ? 'beyond-work' : 'portfolio';
  const activePortfolioView: PortfolioViewId = SUBTAB_TO_VIEW[portfolioTab];
  const hiddenPortfolioViews = useMemo<PortfolioViewId[]>(() => {
    const hidden: PortfolioViewId[] = [];
    if (data.siteConfig.showFeaturedProjects === false) hidden.push('repos');
    if (data.siteConfig.showFeaturedPosts === false) hidden.push('notes');
    return hidden;
  }, [data.siteConfig.showFeaturedProjects, data.siteConfig.showFeaturedPosts]);
  const activeBeyondTabId = useMemo(() => {
    const match = data.tabs.find((t) => t.slug === lifeTab);
    return match ? match.id : (data.tabs[0]?.id ?? null);
  }, [data.tabs, lifeTab]);

  const resumeHref = safeUrl(data.siteConfig.resumePdfUrl) ?? undefined;
  const showResumeButton = Boolean(resumeHref) && data.siteConfig.showResumeButton !== false;

  const handleNavigateHome = useCallback(() => {
    setWorld('portfolio');
    setPortfolioTab('overview');
  }, [setWorld, setPortfolioTab]);

  const handleSelectPortfolioView = useCallback(
    (view: PortfolioViewId) => {
      setPortfolioTab(VIEW_TO_SUBTAB[view]);
    },
    [setPortfolioTab],
  );

  const handleSelectBeyondWork = useCallback(
    (tabId?: string) => {
      if (tabId) {
        const target = data.tabs.find((t) => t.id === tabId);
        if (target) {
          setLifeTab(target.slug);
          return;
        }
      }
      setWorld('life');
    },
    [data.tabs, setLifeTab, setWorld],
  );

  const handleSelectBeyondTab = useCallback(
    (tabId: string) => {
      const target = data.tabs.find((t) => t.id === tabId);
      if (target) {
        setLifeTab(target.slug);
      }
    },
    [data.tabs, setLifeTab],
  );

  const handleToggleBeyondWorkEnabled = useCallback(() => {
    void updateSiteConfig({
      ...data.siteConfig,
      beyondWorkEnabled: !data.siteConfig.beyondWorkEnabled,
    });
  }, [data.siteConfig, updateSiteConfig]);

  const handleReorderBeyondTabs = useCallback(
    (orderedIds: string[]) => {
      void reorderTabsByIds(orderedIds);
    },
    [reorderTabsByIds],
  );

  const handleToggleBeyondTabVisibility = useCallback(
    (tabId: string) => {
      const target = data.tabs.find((t) => t.id === tabId);
      if (target) {
        void saveTab({ ...target, enabled: !target.enabled });
      }
    },
    [data.tabs, saveTab],
  );

  const handleToggleVisitorPreview = useCallback(() => {
    setPreviewAsVisitor(!previewAsVisitor);
  }, [previewAsVisitor, setPreviewAsVisitor]);

  const handleResetSeed = useCallback(() => {
    void resetToSeedData();
  }, [resetToSeedData]);

  return (
    <PortfolioNavigation
      identity={identity}
      activeWorld={activeWorld}
      activePortfolioView={activePortfolioView}
      hiddenPortfolioViews={hiddenPortfolioViews}
      activeBeyondTabId={activeBeyondTabId}
      beyondWorkEnabled={data.siteConfig.beyondWorkEnabled}
      beyondWorkTabs={beyondWorkTabs}
      showResumeButton={showResumeButton}
      resumeHref={resumeHref}
      theme={theme}
      isStudioMode={isStudioMode}
      isVisitorPreview={previewAsVisitor}
      saveStatus={saveStatus}
      saveErrorMessage={saveErrorMessage ?? undefined}
      onNavigateHome={handleNavigateHome}
      onSelectPortfolioView={handleSelectPortfolioView}
      onSelectBeyondWork={handleSelectBeyondWork}
      onSelectBeyondTab={handleSelectBeyondTab}
      onToggleBeyondWorkEnabled={handleToggleBeyondWorkEnabled}
      onReorderBeyondTabs={handleReorderBeyondTabs}
      onToggleBeyondTabVisibility={handleToggleBeyondTabVisibility}
      onManageTabs={onOpenTabManager}
      onToggleTheme={toggleTheme}
      onToggleVisitorPreview={handleToggleVisitorPreview}
      onDownloadBackup={exportBackupJson}
      onResetSeed={handleResetSeed}
    />
  );
}
