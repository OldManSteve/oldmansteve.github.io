export type WorldId = 'portfolio' | 'beyond-work';

export type PortfolioViewId = 'gallery' | 'career-journal' | 'repos' | 'notes';

export type BeyondWorkIconKey =
  | 'utensils'
  | 'gamepad'
  | 'compass'
  | 'book'
  | 'camera'
  | 'music'
  | 'coffee'
  | 'wrench'
  | 'sparkles';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type ThemeMode = 'light' | 'dark';

export interface IdentityConfig {
  name: string;
  handle: string;
  location: string;
}

export interface PortfolioViewItem {
  id: PortfolioViewId;
  label: string;
  shortLabel: string;
}

export interface BeyondWorkTab {
  id: string;
  label: string;
  icon: BeyondWorkIconKey;
  visible: boolean;
  description?: string;
}

export interface StudioExportPayload {
  schemaVersion: number;
  exportedAt: string;
  identity: IdentityConfig;
  publicContent: {
    showResumeButton: boolean;
    beyondWorkEnabled: boolean;
    beyondWorkTabs: BeyondWorkTab[];
  };
  studioDrafts: {
    hiddenBeyondWork: boolean;
    hiddenTabs: BeyondWorkTab[];
  };
}

export interface PortfolioNavigationProps {
  /** Identity block shown on the left; defaults to Benjamin Liew / oldmansteve.github.io / Singapore */
  identity?: IdentityConfig;
  /** Currently active world */
  activeWorld: WorldId;
  /** Active view within the Portfolio world */
  activePortfolioView: PortfolioViewId;
  /** Portfolio views hidden from public visitors (still shown muted in Studio edit mode) */
  hiddenPortfolioViews?: PortfolioViewId[];
  /** Active personal tab within the Beyond Work world */
  activeBeyondTabId: string | null;
  /** Whether Beyond Work is published to public visitors */
  beyondWorkEnabled: boolean;
  /** Dynamic personal tabs rendered in the Beyond Work sub-navigation */
  beyondWorkTabs: BeyondWorkTab[];
  /** Whether to show the Resume PDF link */
  showResumeButton?: boolean;
  /** Path to downloadable resume PDF (default: ./resume.pdf) */
  resumeHref?: string;
  /** Current color theme */
  theme: ThemeMode;
  /** True only in Local Studio Mode (dev-only). When false, zero Studio UI is rendered. */
  isStudioMode: boolean;
  /** When true in Studio Mode, previews the exact visitor experience (hiding edit controls & unpublished items). */
  isVisitorPreview: boolean;
  /** Local auto-save status indicator for Studio Mode */
  saveStatus: SaveStatus;
  /** Optional error text when saveStatus === 'error' */
  saveErrorMessage?: string;
  /** Clicking Identity / Home returns to Portfolio -> Gallery */
  onNavigateHome: () => void;
  /** Selecting one of the 4 Portfolio views */
  onSelectPortfolioView: (view: PortfolioViewId) => void;
  /** Switching into Beyond Work */
  onSelectBeyondWork: (tabId?: string) => void;
  /** Selecting a Beyond Work personal tab */
  onSelectBeyondTab: (tabId: string) => void;
  /** Inline Studio toggle for showing/hiding Beyond Work from visitors */
  onToggleBeyondWorkEnabled?: () => void;
  /** Drag-and-drop / keyboard reorder callback returning the new ordered tab IDs */
  onReorderBeyondTabs?: (orderedIds: string[]) => void;
  /** Inline Studio toggle for showing/hiding an individual Beyond Work tab */
  onToggleBeyondTabVisibility?: (tabId: string) => void;
  /** Callback fired when clicking "Manage Tabs" in Beyond Work edit mode */
  onManageTabs?: () => void;
  /** Toggle Light / Dark mode */
  onToggleTheme: () => void;
  /** Toggle Studio / Visitor Preview (also triggered via Ctrl/Cmd + Shift + E) */
  onToggleVisitorPreview?: () => void;
  /** Export JSON backup of content & studio drafts */
  onDownloadBackup?: () => void;
  /** Reset local seed state */
  onResetSeed?: () => void;
}
