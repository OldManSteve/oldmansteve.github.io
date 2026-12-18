import type {
  BeyondWorkTab,
  IdentityConfig,
  PortfolioViewId,
  StudioExportPayload,
  WorldId,
} from '../types/navigation';

/**
 * Studio chrome is strictly dev-only: Production Visitor mode renders zero Studio UI.
 */
export function shouldRenderStudioChrome(isStudioMode: boolean): boolean {
  return isStudioMode;
}

/**
 * Edit controls (visibility switches, drag handles, Manage Tabs) appear only in Studio Mode
 * when Visitor Preview is OFF.
 */
export function isEffectiveEditMode(
  isStudioMode: boolean,
  isVisitorPreview: boolean
): boolean {
  return isStudioMode && !isVisitorPreview;
}

/**
 * Beyond Work world is accessible if published (`beyondWorkEnabled`), OR if the owner is actively editing.
 */
export function isBeyondWorkAccessible(
  beyondWorkEnabled: boolean,
  isStudioMode: boolean,
  isVisitorPreview: boolean
): boolean {
  return beyondWorkEnabled || isEffectiveEditMode(isStudioMode, isVisitorPreview);
}

/**
 * Returns tabs visible to the current audience:
 * - Edit mode: all tabs (hidden ones stay accessible to the owner)
 * - Visitor / Visitor Preview: only tabs with `visible === true`
 */
export function getVisibleBeyondTabs(
  tabs: BeyondWorkTab[],
  isEditMode: boolean
): BeyondWorkTab[] {
  if (isEditMode) {
    return tabs;
  }
  return tabs.filter((tab) => tab.visible);
}

/**
 * Immutably reorders tabs by moving `sourceId` to the position of `targetId`.
 */
export function reorderBeyondTabs(
  tabs: BeyondWorkTab[],
  sourceId: string,
  targetId: string
): BeyondWorkTab[] {
  if (sourceId === targetId) return tabs;
  const sourceIndex = tabs.findIndex((t) => t.id === sourceId);
  const targetIndex = tabs.findIndex((t) => t.id === targetId);
  if (sourceIndex === -1 || targetIndex === -1) return tabs;

  const next = [...tabs];
  const [moved] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

/**
 * Reorders tabs by an explicit list of IDs, preserving any tabs not listed at the end.
 */
export function reorderBeyondTabsByIds(
  tabs: BeyondWorkTab[],
  orderedIds: string[]
): BeyondWorkTab[] {
  const map = new Map(tabs.map((tab) => [tab.id, tab]));
  const ordered: BeyondWorkTab[] = [];
  for (const id of orderedIds) {
    const found = map.get(id);
    if (found) {
      ordered.push(found);
      map.delete(id);
    }
  }
  for (const remaining of map.values()) {
    ordered.push(remaining);
  }
  return ordered;
}

/**
 * Moves a tab one step left (-1) or right (+1) for accessible keyboard reordering.
 */
export function shiftBeyondTab(
  tabs: BeyondWorkTab[],
  tabId: string,
  direction: -1 | 1
): BeyondWorkTab[] {
  const index = tabs.findIndex((t) => t.id === tabId);
  if (index === -1) return tabs;
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= tabs.length) return tabs;
  const next = [...tabs];
  const [moved] = next.splice(index, 1);
  next.splice(nextIndex, 0, moved);
  return next;
}

/**
 * Immutably toggles `visible` on a single Beyond Work tab.
 */
export function toggleBeyondTabVisibility(
  tabs: BeyondWorkTab[],
  tabId: string
): BeyondWorkTab[] {
  return tabs.map((tab) =>
    tab.id === tabId ? { ...tab, visible: !tab.visible } : tab
  );
}

export interface ResolvedNavigationState {
  activeWorld: WorldId;
  activePortfolioView: PortfolioViewId;
  activeBeyondTabId: string | null;
}

/**
 * Ensures active world and active tab remain valid when toggling between Studio Edit,
 * Visitor Preview, or Production Visitor modes.
 */
export function resolveActiveNavigation(params: {
  activeWorld: WorldId;
  activePortfolioView: PortfolioViewId;
  activeBeyondTabId: string | null;
  beyondWorkEnabled: boolean;
  beyondWorkTabs: BeyondWorkTab[];
  isStudioMode: boolean;
  isVisitorPreview: boolean;
}): ResolvedNavigationState {
  const editMode = isEffectiveEditMode(params.isStudioMode, params.isVisitorPreview);
  const canAccessBeyond = isBeyondWorkAccessible(
    params.beyondWorkEnabled,
    params.isStudioMode,
    params.isVisitorPreview
  );

  if (params.activeWorld === 'beyond-work' && !canAccessBeyond) {
    return {
      activeWorld: 'portfolio',
      activePortfolioView: 'gallery',
      activeBeyondTabId: params.activeBeyondTabId,
    };
  }

  if (params.activeWorld === 'beyond-work') {
    const accessibleTabs = getVisibleBeyondTabs(params.beyondWorkTabs, editMode);
    const activeStillAccessible = accessibleTabs.some(
      (tab) => tab.id === params.activeBeyondTabId
    );
    return {
      activeWorld: 'beyond-work',
      activePortfolioView: params.activePortfolioView,
      activeBeyondTabId: activeStillAccessible
        ? params.activeBeyondTabId
        : (accessibleTabs[0]?.id ?? null),
    };
  }

  return {
    activeWorld: params.activeWorld,
    activePortfolioView: params.activePortfolioView,
    activeBeyondTabId: params.activeBeyondTabId,
  };
}

/**
 * Creates a clean JSON backup payload separating public `public/content.json` data
 * from private `.studio-drafts.json` items.
 */
export function buildStudioExportPayload(params: {
  identity: IdentityConfig;
  showResumeButton: boolean;
  beyondWorkEnabled: boolean;
  beyondWorkTabs: BeyondWorkTab[];
  now?: Date;
}): StudioExportPayload {
  const publicTabs = params.beyondWorkTabs.filter((tab) => tab.visible);
  const hiddenTabs = params.beyondWorkTabs.filter((tab) => !tab.visible);

  return {
    schemaVersion: 1,
    exportedAt: (params.now ?? new Date()).toISOString(),
    identity: params.identity,
    publicContent: {
      showResumeButton: params.showResumeButton,
      beyondWorkEnabled: params.beyondWorkEnabled,
      beyondWorkTabs: params.beyondWorkEnabled ? publicTabs : [],
    },
    studioDrafts: {
      hiddenBeyondWork: !params.beyondWorkEnabled,
      hiddenTabs,
    },
  };
}
