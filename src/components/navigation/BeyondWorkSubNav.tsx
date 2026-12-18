import { useState, type DragEvent, type KeyboardEvent } from 'react';
import { Eye, EyeOff, GripVertical, SlidersHorizontal } from 'lucide-react';
import type { BeyondWorkTab } from '../../types/navigation';
import {
  getVisibleBeyondTabs,
  reorderBeyondTabs,
  shiftBeyondTab,
} from '../../utils/navigationLogic';
import { BeyondWorkIcon } from './BeyondWorkIcon';

interface BeyondWorkSubNavProps {
  tabs: BeyondWorkTab[];
  activeTabId: string | null;
  isEditMode: boolean;
  onSelectTab: (tabId: string) => void;
  onReorderTabs?: (orderedIds: string[]) => void;
  onToggleTabVisibility?: (tabId: string) => void;
  onManageTabs?: () => void;
}

export function BeyondWorkSubNav({
  tabs,
  activeTabId,
  isEditMode,
  onSelectTab,
  onReorderTabs,
  onToggleTabVisibility,
  onManageTabs,
}: BeyondWorkSubNavProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const visibleTabs = getVisibleBeyondTabs(tabs, isEditMode);

  const handleDragStart = (e: DragEvent<HTMLDivElement>, tabId: string) => {
    if (!isEditMode) return;
    setDraggedId(tabId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tabId);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>, tabId: string) => {
    if (!isEditMode || !draggedId || draggedId === tabId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== tabId) {
      setDragOverId(tabId);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetId: string) => {
    if (!isEditMode) return;
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      const next = reorderBeyondTabs(tabs, sourceId, targetId);
      onReorderTabs?.(next.map((t) => t.id));
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, tabId: string) => {
    if (!isEditMode) return;
    if (e.altKey && e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = shiftBeyondTab(tabs, tabId, -1);
      onReorderTabs?.(next.map((t) => t.id));
    } else if (e.altKey && e.key === 'ArrowRight') {
      e.preventDefault();
      const next = shiftBeyondTab(tabs, tabId, 1);
      onReorderTabs?.(next.map((t) => t.id));
    }
  };

  return (
    <div
      className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-[#F4F6F6]/70 dark:bg-[#101415]/90"
      data-testid="beyond-work-subnav"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-12">
          <nav
            aria-label="Beyond Work sections"
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto h-full -mx-1 px-1"
          >
            {visibleTabs.length === 0 ? (
              <span className="text-xs text-zinc-500 dark:text-zinc-400 py-2">
                No published personal tabs yet.
              </span>
            ) : (
              visibleTabs.map((tab) => {
                const isActive = tab.id === activeTabId;
                const isHidden = !tab.visible;
                const isDragging = draggedId === tab.id;
                const isDropTarget = dragOverId === tab.id && draggedId !== tab.id;

                return (
                  <div
                    key={tab.id}
                    draggable={isEditMode}
                    onDragStart={(e) => handleDragStart(e, tab.id)}
                    onDragOver={(e) => handleDragOver(e, tab.id)}
                    onDragLeave={() => {
                      if (dragOverId === tab.id) setDragOverId(null);
                    }}
                    onDrop={(e) => handleDrop(e, tab.id)}
                    onDragEnd={handleDragEnd}
                    data-testid={`beyond-tab-item-${tab.id}`}
                    className={`group relative flex items-center h-full shrink-0 transition-all duration-150 ${
                      isDragging ? 'opacity-45' : 'opacity-100'
                    } ${
                      isDropTarget
                        ? 'ring-2 ring-inset ring-[#0F766E] dark:ring-[#2DD4BF] rounded-md'
                        : ''
                    }`}
                  >
                    {isEditMode && (
                      <span
                        className="pl-1.5 pr-0.5 text-zinc-400 dark:text-zinc-500 cursor-grab active:cursor-grabbing select-none"
                        title="Drag to reorder (or Alt+Left / Alt+Right)"
                        aria-hidden="true"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectTab(tab.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, tab.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative h-full inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#2DD4BF] ${
                        isEditMode ? 'pl-1 pr-1.5' : 'px-3'
                      } ${
                        isActive
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : isHidden
                            ? 'text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                      }`}
                    >
                      <BeyondWorkIcon icon={tab.icon} className="w-4 h-4 shrink-0" />
                      <span className={isHidden ? 'line-through decoration-zinc-400/70' : ''}>
                        {tab.label}
                      </span>
                      {isEditMode && isHidden && (
                        <span className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                          (Hidden)
                        </span>
                      )}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-1 bottom-0 h-0.5 bg-[#0F766E] dark:bg-[#2DD4BF]"
                        />
                      )}
                    </button>

                    {isEditMode && (
                      <button
                        type="button"
                        onClick={() => onToggleTabVisibility?.(tab.id)}
                        aria-label={
                          isHidden
                            ? `Show "${tab.label}" to visitors`
                            : `Hide "${tab.label}" from visitors`
                        }
                        aria-pressed={!isHidden}
                        title={
                          isHidden
                            ? 'Hidden from visitors (click to publish)'
                            : 'Visible to visitors (click to hide)'
                        }
                        className={`mr-1 inline-flex items-center justify-center w-7 h-7 rounded transition-colors focus-visible:outline-2 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#2DD4BF] ${
                          isHidden
                            ? 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
                            : 'text-zinc-400 dark:text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {isHidden ? (
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </nav>

          {isEditMode && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden xl:inline text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                Drag to reorder
              </span>
              <button
                type="button"
                onClick={onManageTabs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] dark:focus-visible:outline-[#2DD4BF]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Manage Tabs</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
