import { describe, expect, it } from 'vitest';
import { DEFAULT_IDENTITY } from '../../data/navigationConfig';
import type { BeyondWorkTab } from '../../types/navigation';
import {
  buildStudioExportPayload,
  getVisibleBeyondTabs,
  isBeyondWorkAccessible,
  isEffectiveEditMode,
  reorderBeyondTabs,
  reorderBeyondTabsByIds,
  resolveActiveNavigation,
  shiftBeyondTab,
  shouldRenderStudioChrome,
  toggleBeyondTabVisibility,
} from '../navigationLogic';

const SAMPLE_TABS: BeyondWorkTab[] = [
  { id: 'cooking-recipes', label: 'Cooking Recipes', icon: 'utensils', visible: true },
  { id: 'games', label: 'Games', icon: 'gamepad', visible: true },
  { id: 'other-projects', label: 'Other Projects', icon: 'compass', visible: true },
];

describe('AI Studio Navigation Harness Logic (navigationLogic.ts)', () => {
  it('renders zero Studio chrome and disables edit mode in Production Visitor mode', () => {
    expect(shouldRenderStudioChrome(false)).toBe(false);
    expect(isEffectiveEditMode(false, false)).toBe(false);
    expect(isEffectiveEditMode(false, true)).toBe(false);
  });

  it('enables Studio chrome in dev; disables edit controls during Visitor Preview', () => {
    expect(shouldRenderStudioChrome(true)).toBe(true);
    expect(isEffectiveEditMode(true, false)).toBe(true);
    expect(isEffectiveEditMode(true, true)).toBe(false);
  });

  it('hides unpublished Beyond Work world from visitors and preview', () => {
    expect(isBeyondWorkAccessible(false, false, false)).toBe(false);
    expect(isBeyondWorkAccessible(false, true, true)).toBe(false);
    expect(isBeyondWorkAccessible(false, true, false)).toBe(true);
    expect(isBeyondWorkAccessible(true, false, false)).toBe(true);
  });

  it('keeps hidden tabs accessible in edit mode only', () => {
    const modified = toggleBeyondTabVisibility(SAMPLE_TABS, 'games');
    const inEdit = getVisibleBeyondTabs(modified, true);
    const inVisitor = getVisibleBeyondTabs(modified, false);

    expect(inEdit).toHaveLength(3);
    expect(inEdit.find((t) => t.id === 'games')?.visible).toBe(false);
    expect(inVisitor.map((t) => t.id)).toEqual(['cooking-recipes', 'other-projects']);
  });

  it('reorders tabs immutably via drag, keyboard shift, and ordered ID list', () => {
    const reordered = reorderBeyondTabs(SAMPLE_TABS, 'other-projects', 'cooking-recipes');
    expect(reordered.map((t) => t.id)).toEqual(['other-projects', 'cooking-recipes', 'games']);
    expect(SAMPLE_TABS[0].id).toBe('cooking-recipes');

    const shifted = shiftBeyondTab(SAMPLE_TABS, 'cooking-recipes', 1);
    expect(shifted.map((t) => t.id)).toEqual(['games', 'cooking-recipes', 'other-projects']);

    const byIds = reorderBeyondTabsByIds(SAMPLE_TABS, ['games', 'other-projects', 'cooking-recipes']);
    expect(byIds.map((t) => t.id)).toEqual(['games', 'other-projects', 'cooking-recipes']);
  });

  it('falls back to Portfolio -> Gallery when Beyond Work is unpublished in Visitor Preview', () => {
    const resolved = resolveActiveNavigation({
      activeWorld: 'beyond-work',
      activePortfolioView: 'notes',
      activeBeyondTabId: 'cooking-recipes',
      beyondWorkEnabled: false,
      beyondWorkTabs: SAMPLE_TABS,
      isStudioMode: true,
      isVisitorPreview: true,
    });
    expect(resolved.activeWorld).toBe('portfolio');
    expect(resolved.activePortfolioView).toBe('gallery');
  });

  it('falls back to first visible tab when active tab is hidden in Visitor Preview', () => {
    const tabsWithHiddenFirst = toggleBeyondTabVisibility(SAMPLE_TABS, 'cooking-recipes');
    const resolved = resolveActiveNavigation({
      activeWorld: 'beyond-work',
      activePortfolioView: 'gallery',
      activeBeyondTabId: 'cooking-recipes',
      beyondWorkEnabled: true,
      beyondWorkTabs: tabsWithHiddenFirst,
      isStudioMode: true,
      isVisitorPreview: true,
    });
    expect(resolved.activeWorld).toBe('beyond-work');
    expect(resolved.activeBeyondTabId).toBe('games');
  });

  it('separates public content from private studio drafts in export payload', () => {
    const tabs = toggleBeyondTabVisibility(SAMPLE_TABS, 'games');
    const payload = buildStudioExportPayload({
      identity: DEFAULT_IDENTITY,
      showResumeButton: true,
      beyondWorkEnabled: true,
      beyondWorkTabs: tabs,
      now: new Date('2026-12-18T00:00:00.000Z'),
    });
    expect(payload.publicContent.beyondWorkTabs.map((t) => t.id)).toEqual([
      'cooking-recipes',
      'other-projects',
    ]);
    expect(payload.studioDrafts.hiddenTabs.map((t) => t.id)).toEqual(['games']);
    expect(payload.studioDrafts.hiddenBeyondWork).toBe(false);
  });
});
