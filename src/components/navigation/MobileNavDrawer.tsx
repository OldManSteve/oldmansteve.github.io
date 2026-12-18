import { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type {
  BeyondWorkTab,
  IdentityConfig,
  PortfolioViewId,
  ThemeMode,
  WorldId,
} from '../../types/navigation';
import { PORTFOLIO_VIEWS } from '../../data/navigationConfig';
import {
  getVisibleBeyondTabs,
  isBeyondWorkAccessible,
  shiftBeyondTab,
} from '../../utils/navigationLogic';
import { BeyondWorkIcon } from './BeyondWorkIcon';

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  identity: IdentityConfig;
  activeWorld: WorldId;
  activePortfolioView: PortfolioViewId;
  hiddenPortfolioViews?: PortfolioViewId[];
  activeBeyondTabId: string | null;
  beyondWorkEnabled: boolean;
  beyondWorkTabs: BeyondWorkTab[];
  showResumeButton: boolean;
  resumeHref: string;
  theme: ThemeMode;
  isStudioMode: boolean;
  isEditMode: boolean;
  onNavigateHome: () => void;
  onSelectPortfolioView: (view: PortfolioViewId) => void;
  onSelectBeyondWork: (tabId?: string) => void;
  onSelectBeyondTab: (tabId: string) => void;
  onToggleBeyondWorkEnabled?: () => void;
  onReorderBeyondTabs?: (orderedIds: string[]) => void;
  onToggleBeyondTabVisibility?: (tabId: string) => void;
  onManageTabs?: () => void;
  onToggleTheme: () => void;
  onDownloadBackup?: () => void;
  onResetSeed?: () => void;
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  identity,
  activeWorld,
  activePortfolioView,
  hiddenPortfolioViews = [],
  activeBeyondTabId,
  beyondWorkEnabled,
  beyondWorkTabs,
  showResumeButton,
  resumeHref,
  theme,
  isStudioMode,
  isEditMode,
  onNavigateHome,
  onSelectPortfolioView,
  onSelectBeyondWork,
  onSelectBeyondTab,
  onToggleBeyondWorkEnabled,
  onReorderBeyondTabs,
  onToggleBeyondTabVisibility,
  onManageTabs,
  onToggleTheme,
  onDownloadBackup,
  onResetSeed,
}: MobileNavDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showBeyondWorld = isBeyondWorkAccessible(
    beyondWorkEnabled,
    isStudioMode,
    !isEditMode
  );
  const visibleTabs = getVisibleBeyondTabs(beyondWorkTabs, isEditMode);

  return (
    <div
      id="mobile-navigation-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      className="fixed inset-0 z-50 lg:hidden flex justify-end"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={onClose}
        className="fixed inset-0 bg-zinc-950/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#121216] border-l border-zinc-200 dark:border-zinc-800 h-full flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              onNavigateHome();
              onClose();
            }}
            className="text-left focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
          >
            <div className="font-display text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {identity.name}
            </div>
            <div className="text-xs font-mono-tech text-zinc-500 dark:text-zinc-400">
              {identity.handle} · {identity.location}
            </div>
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center w-11 h-11 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile navigation" className="flex-1 px-5 py-5 space-y-6">
          {/* Portfolio World */}
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-2">
              Portfolio
            </div>
            <ul className="space-y-1">
              {PORTFOLIO_VIEWS.filter(
                (view) => isEditMode || !hiddenPortfolioViews.includes(view.id),
              ).map((view) => {
                const isActive =
                  activeWorld === 'portfolio' && activePortfolioView === view.id;
                const isHidden = hiddenPortfolioViews.includes(view.id);
                return (
                  <li key={view.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPortfolioView(view.id);
                        onClose();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors min-h-11 ${
                        isActive
                          ? 'bg-[#1D4ED8]/8 dark:bg-[#60A5FA]/12 text-[#1D4ED8] dark:text-[#60A5FA]'
                          : isHidden
                            ? 'text-zinc-400 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={isHidden ? 'line-through opacity-75' : ''}>
                          {view.label}
                        </span>
                        {isEditMode && isHidden && (
                          <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                            (Hidden)
                          </span>
                        )}
                      </span>
                      {isActive && (
                        <span className="text-xs font-normal text-[#1D4ED8] dark:text-[#60A5FA]">
                          Active
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Beyond Work World */}
          {showBeyondWorld && (
            <div className="pt-5 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center justify-between gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectBeyondWork();
                    onClose();
                  }}
                  aria-current={activeWorld === 'beyond-work' ? 'page' : undefined}
                  className={`flex-1 flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium min-h-11 transition-colors ${
                    activeWorld === 'beyond-work'
                      ? 'bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 text-[#0F766E] dark:text-[#2DD4BF]'
                      : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={!beyondWorkEnabled ? 'line-through opacity-75' : ''}>
                      Beyond Work
                    </span>
                    {isEditMode && !beyondWorkEnabled && (
                      <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                        (Hidden)
                      </span>
                    )}
                  </span>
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
                    className="inline-flex items-center justify-center w-11 h-11 rounded-md border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {beyondWorkEnabled ? (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              {/* Beyond Work personal tabs when inside Beyond Work */}
              {activeWorld === 'beyond-work' && (
                <div className="mt-2 pl-3 border-l border-zinc-200 dark:border-zinc-800 space-y-1">
                  {visibleTabs.map((tab, idx) => {
                    const isTabActive = tab.id === activeBeyondTabId;
                    const isHidden = !tab.visible;
                    return (
                      <div key={tab.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectBeyondTab(tab.id);
                            onClose();
                          }}
                          aria-current={isTabActive ? 'page' : undefined}
                          className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-md text-sm min-h-11 transition-colors ${
                            isTabActive
                              ? 'text-[#0F766E] dark:text-[#2DD4BF] font-medium bg-[#0F766E]/8 dark:bg-[#2DD4BF]/10'
                              : isHidden
                                ? 'text-zinc-400 dark:text-zinc-500'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                          }`}
                        >
                          <BeyondWorkIcon icon={tab.icon} className="w-4 h-4 shrink-0" />
                          <span className={`truncate ${isHidden ? 'line-through' : ''}`}>
                            {tab.label}
                          </span>
                          {isEditMode && isHidden && (
                            <span className="text-[11px] text-zinc-500">(Hidden)</span>
                          )}
                        </button>

                        {isEditMode && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const next = shiftBeyondTab(beyondWorkTabs, tab.id, -1);
                                onReorderBeyondTabs?.(next.map((t) => t.id));
                              }}
                              aria-label={`Move "${tab.label}" up`}
                              className="inline-flex items-center justify-center w-8 h-9 rounded text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === visibleTabs.length - 1}
                              onClick={() => {
                                const next = shiftBeyondTab(beyondWorkTabs, tab.id, 1);
                                onReorderBeyondTabs?.(next.map((t) => t.id));
                              }}
                              aria-label={`Move "${tab.label}" down`}
                              className="inline-flex items-center justify-center w-8 h-9 rounded text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleBeyondTabVisibility?.(tab.id)}
                              aria-label={
                                isHidden
                                  ? `Show "${tab.label}" to visitors`
                                  : `Hide "${tab.label}" from visitors`
                              }
                              className="inline-flex items-center justify-center w-8 h-9 rounded text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              {isHidden ? (
                                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {isEditMode && (
                    <button
                      type="button"
                      onClick={() => {
                        onManageTabs?.();
                        onClose();
                      }}
                      className="w-full mt-2 inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 min-h-11"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Manage Tabs</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Footer Actions inside Mobile Drawer */}
        <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
          <div className="flex items-center gap-2">
            {showResumeButton && (
              <a
                href={resumeHref}
                download="Benjamin-Liew-Resume.pdf"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 rounded-md hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors min-h-11"
              >
                <FileDown className="w-4 h-4" aria-hidden="true" />
                <span>Resume PDF</span>
              </a>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 min-h-11"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>

          {isStudioMode && isEditMode && (
            <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onDownloadBackup?.();
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 min-h-10"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSeed?.();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 min-h-10"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Seed</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
