import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, FileDown, Menu, Moon, Sun } from 'lucide-react';
import type { PortfolioNavigationProps } from '../../types/navigation';
import { DEFAULT_IDENTITY, PORTFOLIO_VIEWS } from '../../data/navigationConfig';
import {
  isBeyondWorkAccessible,
  isEffectiveEditMode,
  shouldRenderStudioChrome,
} from '../../utils/navigationLogic';
import { StudioControlBar } from './StudioControlBar';
import { BeyondWorkSubNav } from './BeyondWorkSubNav';
import { MobileNavDrawer } from './MobileNavDrawer';

export function PortfolioNavigation({
  identity = DEFAULT_IDENTITY,
  activeWorld,
  activePortfolioView,
  hiddenPortfolioViews = [],
  activeBeyondTabId,
  beyondWorkEnabled,
  beyondWorkTabs,
  showResumeButton = true,
  resumeHref = './resume.pdf',
  theme,
  isStudioMode,
  isVisitorPreview,
  saveStatus,
  saveErrorMessage,
  onNavigateHome,
  onSelectPortfolioView,
  onSelectBeyondWork,
  onSelectBeyondTab,
  onToggleBeyondWorkEnabled,
  onReorderBeyondTabs,
  onToggleBeyondTabVisibility,
  onManageTabs,
  onToggleTheme,
  onToggleVisitorPreview,
  onDownloadBackup,
  onResetSeed,
}: PortfolioNavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);

  const renderStudioChrome = shouldRenderStudioChrome(isStudioMode);
  const isEditMode = isEffectiveEditMode(isStudioMode, isVisitorPreview);
  const showBeyondWorld = isBeyondWorkAccessible(
    beyondWorkEnabled,
    isStudioMode,
    isVisitorPreview
  );
  const showBeyondSubNav = activeWorld === 'beyond-work' && showBeyondWorld;

  // Global Ctrl/Cmd + Shift + E shortcut for Studio / Visitor Preview toggle
  useEffect(() => {
    if (!isStudioMode || !onToggleVisitorPreview) return;

    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        onToggleVisitorPreview();
      }
    };

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [isStudioMode, onToggleVisitorPreview]);

  const handleCloseMobileMenu = () => {
    setMobileMenuOpen(false);
    // Restore focus cleanly to trigger button
    requestAnimationFrame(() => {
      mobileMenuButtonRef.current?.focus();
    });
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#121216]/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 transition-colors duration-150">
        {/* Dev-Only Local Studio Bar (zero DOM output when isStudioMode === false) */}
        {renderStudioChrome && (
          <StudioControlBar
            isVisitorPreview={isVisitorPreview}
            saveStatus={saveStatus}
            saveErrorMessage={saveErrorMessage}
            onToggleVisitorPreview={onToggleVisitorPreview}
            onDownloadBackup={onDownloadBackup}
            onResetSeed={onResetSeed}
          />
        )}

        {/* Primary Three-Zone Navigation Row */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4 lg:gap-8">
            {/* Zone 1: Identity / Home Navigation */}
            <button
              type="button"
              onClick={onNavigateHome}
              aria-label={`${identity.name}, ${identity.handle}, ${identity.location} — Return to Portfolio Gallery`}
              className="group text-left shrink-0 py-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
            >
              <span className="block font-display text-lg sm:text-[19px] font-semibold tracking-tight leading-tight text-zinc-950 dark:text-zinc-50 group-hover:text-[#1D4ED8] dark:group-hover:text-[#60A5FA] transition-colors whitespace-nowrap">
                {identity.name}
              </span>
              <span className="block text-[11px] font-mono-tech text-zinc-500 dark:text-zinc-400 leading-tight whitespace-nowrap mt-0.5">
                <span>{identity.handle}</span>
                <span aria-hidden="true" className="mx-1.5 text-zinc-300 dark:text-zinc-600">
                  ·
                </span>
                <span>{identity.location}</span>
              </span>
            </button>

            {/* Zone 2: Two-World Desktop Navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-6 h-16 min-w-0"
            >
              {/* Portfolio World views (hidden views vanish for visitors, remain muted in Studio edit mode) */}
              <div className="flex items-center gap-5 h-full" role="group" aria-label="Portfolio world">
                {PORTFOLIO_VIEWS.filter(
                  (view) => isEditMode || !hiddenPortfolioViews.includes(view.id),
                ).map((view) => {
                  const isActive =
                    activeWorld === 'portfolio' && activePortfolioView === view.id;
                  const isHidden = hiddenPortfolioViews.includes(view.id);
                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => onSelectPortfolioView(view.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] ${
                        isActive
                          ? 'text-zinc-950 dark:text-white'
                          : isHidden
                            ? 'text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                      }`}
                    >
                      <span className={isHidden ? 'line-through decoration-zinc-400/70' : ''}>
                        {view.label}
                      </span>
                      {isEditMode && isHidden && (
                        <span className="ml-1 text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                          (Hidden)
                        </span>
                      )}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1D4ED8] dark:bg-[#60A5FA]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* World Divider + Beyond Work World */}
              {showBeyondWorld && (
                <>
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-zinc-200 dark:bg-zinc-700 shrink-0"
                  />
                  <div className="flex items-center gap-1 h-full shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectBeyondWork()}
                      aria-current={activeWorld === 'beyond-work' ? 'page' : undefined}
                      className={`relative h-full inline-flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#2DD4BF] ${
                        activeWorld === 'beyond-work'
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : !beyondWorkEnabled
                            ? 'text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-[#0F766E] dark:hover:text-[#2DD4BF]'
                      }`}
                    >
                      <span className={!beyondWorkEnabled ? 'line-through decoration-zinc-400/70' : ''}>
                        Beyond Work
                      </span>
                      {isEditMode && !beyondWorkEnabled && (
                        <span className="ml-1.5 text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                          (Hidden)
                        </span>
                      )}
                      {activeWorld === 'beyond-work' && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0F766E] dark:bg-[#2DD4BF]"
                        />
                      )}
                    </button>

                    {isEditMode && (
                      <button
                        type="button"
                        onClick={onToggleBeyondWorkEnabled}
                        aria-label={
                          beyondWorkEnabled
                            ? 'Hide Beyond Work from visitors'
                            : 'Show Beyond Work to visitors'
                        }
                        aria-pressed={beyondWorkEnabled}
                        title={
                          beyondWorkEnabled
                            ? 'Beyond Work is visible to visitors (click to hide)'
                            : 'Beyond Work is hidden from visitors (click to show)'
                        }
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#2DD4BF]"
                      >
                        {beyondWorkEnabled ? (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                </>
              )}
            </nav>

            {/* Zone 3: Primary Visitor Actions + Mobile Trigger */}
            <div className="flex items-center gap-2 shrink-0">
              {showResumeButton && (
                <a
                  href={resumeHref}
                  download="Benjamin-Liew-Resume.pdf"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100 border border-zinc-300 dark:border-zinc-700 rounded-md hover:border-zinc-900 dark:hover:border-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
                >
                  <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resume PDF</span>
                </a>
              )}

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={
                  theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
                }
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-md text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                ref={mobileMenuButtonRef}
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation-drawer"
                aria-label="Open navigation menu"
                className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Secondary Sub-Navigation (Beyond Work Only) */}
        {showBeyondSubNav && (
          <BeyondWorkSubNav
            tabs={beyondWorkTabs}
            activeTabId={activeBeyondTabId}
            isEditMode={isEditMode}
            onSelectTab={onSelectBeyondTab}
            onReorderTabs={onReorderBeyondTabs}
            onToggleTabVisibility={onToggleBeyondTabVisibility}
            onManageTabs={onManageTabs}
          />
        )}
      </header>

      {/* Mobile Navigation Drawer (rendered as sibling of header so backdrop-blur never traps fixed positioning) */}
      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={handleCloseMobileMenu}
        identity={identity}
        activeWorld={activeWorld}
        activePortfolioView={activePortfolioView}
        hiddenPortfolioViews={hiddenPortfolioViews}
        activeBeyondTabId={activeBeyondTabId}
        beyondWorkEnabled={beyondWorkEnabled}
        beyondWorkTabs={beyondWorkTabs}
        showResumeButton={showResumeButton}
        resumeHref={resumeHref}
        theme={theme}
        isStudioMode={isStudioMode}
        isEditMode={isEditMode}
        onNavigateHome={onNavigateHome}
        onSelectPortfolioView={onSelectPortfolioView}
        onSelectBeyondWork={onSelectBeyondWork}
        onSelectBeyondTab={onSelectBeyondTab}
        onToggleBeyondWorkEnabled={onToggleBeyondWorkEnabled}
        onReorderBeyondTabs={onReorderBeyondTabs}
        onToggleBeyondTabVisibility={onToggleBeyondTabVisibility}
        onManageTabs={onManageTabs}
        onToggleTheme={onToggleTheme}
        onDownloadBackup={onDownloadBackup}
        onResetSeed={onResetSeed}
      />
    </>
  );
}
