import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Download,
  Eye,
  Info,
  Loader2,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import type { SaveStatus } from '../../types/navigation';

interface StudioControlBarProps {
  isVisitorPreview: boolean;
  saveStatus: SaveStatus;
  saveErrorMessage?: string;
  onToggleVisitorPreview?: () => void;
  onDownloadBackup?: () => void;
  onResetSeed?: () => void;
}

function SaveStatusDisplay({
  saveStatus,
  saveErrorMessage,
}: {
  saveStatus: SaveStatus;
  saveErrorMessage?: string;
}) {
  switch (saveStatus) {
    case 'saving':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap">
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          <span>Saving…</span>
        </span>
      );
    case 'saved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Saved locally</span>
        </span>
      );
    case 'error':
      return (
        <span
          className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap"
          title={saveErrorMessage || 'Could not write local JSON file'}
        >
          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{saveErrorMessage ? `Error: ${saveErrorMessage}` : 'Save error'}</span>
        </span>
      );
    case 'idle':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Idle</span>
        </span>
      );
  }
}

export function StudioControlBar({
  isVisitorPreview,
  saveStatus,
  saveErrorMessage,
  onToggleVisitorPreview,
  onDownloadBackup,
  onResetSeed,
}: StudioControlBarProps) {
  const [showStorageNote, setShowStorageNote] = useState(false);

  return (
    <div
      role="region"
      aria-label="Local Studio controls"
      className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100/90 dark:bg-[#141419] text-zinc-800 dark:text-zinc-200 transition-colors duration-150"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="min-h-10 py-1.5 flex items-center justify-between gap-3 sm:gap-6">
          {/* Left: Studio / Visitor Preview Segmented Switch */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              role="group"
              aria-label="Studio view mode"
              className="inline-flex items-center p-0.5 rounded-md bg-zinc-200/80 dark:bg-zinc-800/90 shrink-0"
            >
              <button
                type="button"
                onClick={() => {
                  if (isVisitorPreview) onToggleVisitorPreview?.();
                }}
                aria-pressed={!isVisitorPreview}
                title="Studio edit mode (Ctrl/Cmd+Shift+E)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] ${
                  !isVisitorPreview
                    ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
                <span>Studio</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isVisitorPreview) onToggleVisitorPreview?.();
                }}
                aria-pressed={isVisitorPreview}
                title="Preview exact visitor view (Ctrl/Cmd+Shift+E)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[5px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] ${
                  isVisitorPreview
                    ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <Eye className="w-3 h-3" aria-hidden="true" />
                <span>Visitor Preview</span>
              </button>
            </div>

            {isVisitorPreview ? (
              <span className="hidden sm:inline text-xs text-zinc-600 dark:text-zinc-400 truncate">
                Previewing public view — edit controls &amp; hidden items are concealed (Ctrl/Cmd+Shift+E)
              </span>
            ) : (
              <div className="hidden md:flex items-center gap-2 min-w-0">
                <span className="h-3.5 w-px bg-zinc-300 dark:bg-zinc-700 shrink-0" aria-hidden="true" />
                <div role="status" aria-live="polite" className="flex items-center gap-2 min-w-0">
                  <SaveStatusDisplay
                    saveStatus={saveStatus}
                    saveErrorMessage={saveErrorMessage}
                  />
                  <span className="hidden lg:inline text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    · Local{' '}
                    <code className="font-mono-tech text-[11px] text-zinc-700 dark:text-zinc-300">
                      public/content.json
                    </code>
                    {' · '}hidden in{' '}
                    <code className="font-mono-tech text-[11px] text-zinc-700 dark:text-zinc-300">
                      .studio-drafts.json
                    </code>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStorageNote((prev) => !prev)}
                  aria-expanded={showStorageNote}
                  aria-label="Toggle local save storage details"
                  className="lg:hidden inline-flex items-center justify-center w-6 h-6 rounded text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Right: Compact status on mobile + Studio actions on desktop */}
          <div className="flex items-center gap-2 shrink-0">
            {!isVisitorPreview && (
              <div className="flex md:hidden items-center gap-1.5" role="status" aria-live="polite">
                <SaveStatusDisplay
                  saveStatus={saveStatus}
                  saveErrorMessage={saveErrorMessage}
                />
                <button
                  type="button"
                  onClick={() => setShowStorageNote((prev) => !prev)}
                  aria-expanded={showStorageNote}
                  aria-label="Local auto-save storage info"
                  className="inline-flex items-center justify-center w-7 h-7 rounded text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {!isVisitorPreview && (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onDownloadBackup}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download JSON backup</span>
                </button>
                <button
                  type="button"
                  onClick={onResetSeed}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Seed</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional expandable storage detail for compact viewports */}
        {showStorageNote && !isVisitorPreview && (
          <div className="lg:hidden pb-2 pt-1 text-xs text-zinc-600 dark:text-zinc-400 border-t border-zinc-200/80 dark:border-zinc-800/80">
            Edits auto-save locally to{' '}
            <code className="font-mono-tech text-[11px] text-zinc-800 dark:text-zinc-200">
              public/content.json
            </code>
            . Hidden tabs and unpublished worlds stay private in{' '}
            <code className="font-mono-tech text-[11px] text-zinc-800 dark:text-zinc-200">
              .studio-drafts.json
            </code>
            .
          </div>
        )}
      </div>
    </div>
  );
}
