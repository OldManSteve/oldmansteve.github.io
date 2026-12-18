import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Settings2,
  Star,
  Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type { PostItem } from '../types/content';
import { dedupeTags, safeUrl } from '../utils/sanitize';
import { TabIcon } from './Navbar';
import type { ReaderTarget } from './PostReaderModal';

interface BeyondWorkViewProps {
  onOpenReader: (target: ReaderTarget) => void;
  onEditPost: (post: PostItem | null, defaults?: { world: 'life'; tabSlug: string }) => void;
  onOpenTabManager: () => void;
}

export function BeyondWorkView({
  onOpenReader,
  onEditPost,
  onOpenTabManager,
}: BeyondWorkViewProps) {
  const { data, canEdit, lifeTab, saveTab, savePost, deletePost, reorderPosts } = usePortfolio();

  const [activeLifeTag, setActiveLifeTag] = useState<string>('All');
  const [railIdx, setRailIdx] = useState<number>(1);
  const [dragPostId, setDragPostId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [inlineChecked, setInlineChecked] = useState<Record<string, boolean>>({});

  const railRef = useRef<HTMLDivElement | null>(null);

  const currentTab = useMemo(
    () => data.tabs.find((t) => t.slug === lifeTab) || data.tabs[0],
    [data.tabs, lifeTab],
  );

  const tabPosts = useMemo(() => {
    if (!currentTab) return [];
    return data.posts.filter(
      (p) => p.world === 'life' && p.tabSlug === currentTab.slug && (canEdit || p.published),
    );
  }, [data.posts, currentTab, canEdit]);

  const tabTags = useMemo(
    () => ['All', ...dedupeTags(tabPosts.flatMap((p) => p.tags))],
    [tabPosts],
  );

  const filteredPosts = useMemo(
    () =>
      tabPosts.filter(
        (p) =>
          activeLifeTag === 'All' ||
          p.tags.some((t) => t.toLowerCase() === activeLifeTag.toLowerCase()),
      ),
    [tabPosts, activeLifeTag],
  );

  const scrollRail = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.68));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const handleRailScroll = (el: HTMLDivElement) => {
    const total = filteredPosts.length;
    if (total <= 1) {
      setRailIdx(1);
      return;
    }
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    const ratio = el.scrollLeft / maxScroll;
    setRailIdx(Math.min(total, Math.max(1, Math.round(ratio * (total - 1)) + 1)));
  };

  return (
    <div className="section-stack">
      {/* Warm Stationery Header Band */}
      <section
        className={
          canEdit && (!data.siteConfig.beyondWorkEnabled || (currentTab && !currentTab.enabled))
            ? 'section-hidden-draft'
            : undefined
        }
      >
        <div className="section-header">
          <div style={{ maxWidth: '60ch' }}>
            <div className="section-kicker" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {currentTab && <TabIcon icon={currentTab.icon} size={13} />}
              <span>Beyond Work · {currentTab?.label || 'Personal Journal'}</span>
            </div>
            <h1>{currentTab?.label || 'Beyond Work'}</h1>
            <p className="ws-hero-lead" style={{ marginTop: 10 }}>
              {currentTab?.description || data.siteConfig.beyondWorkIntro}
            </p>
          </div>

          {canEdit && currentTab && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`inline-eye-btn ${currentTab.enabled ? 'is-on' : 'is-off'}`}
                onClick={() => void saveTab({ ...currentTab, enabled: !currentTab.enabled })}
                title={
                  currentTab.enabled
                    ? `Hide "${currentTab.label}" tab from visitors`
                    : `Show "${currentTab.label}" tab to visitors`
                }
                aria-label="Toggle tab visibility"
              >
                {currentTab.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button type="button" className="btn btn-sm" onClick={onOpenTabManager}>
                <Settings2 size={14} />
                <span>Manage Tabs</span>
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  onEditPost(null, { world: 'life', tabSlug: currentTab.slug })
                }
              >
                <Plus size={14} />
                <span>New {currentTab.label} Post</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Scoped Tag Filter + Horizontal Rail Controls */}
      <div className="ws-control-bar">
        <div className="ws-lens-wrap">
          <span className="ws-lens-label">Filter</span>
          <div className="skill-lens-pills">
            {tabTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`tag-pill clickable ${activeLifeTag === tag ? 'selected' : ''}`}
                onClick={() => setActiveLifeTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        {filteredPosts.length > 0 && (
          <div className="ws-rail-nav">
            <span className="ws-progress-readout">
              {String(Math.min(railIdx, filteredPosts.length)).padStart(2, '0')} /{' '}
              {String(filteredPosts.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              className="btn btn-icon"
              onClick={() => scrollRail(-1)}
              aria-label="Previous personal exhibit"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="btn btn-icon"
              onClick={() => scrollRail(1)}
              aria-label="Next personal exhibit"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Horizontal Scroll-Snap Beyond Work Exhibit Rail */}
      {filteredPosts.length > 0 ? (
        <div
          ref={railRef}
          className="ws-rail"
          tabIndex={0}
          aria-label="Beyond Work horizontal exhibit rail"
          onScroll={(e) => handleRailScroll(e.currentTarget)}
        >
          {filteredPosts.map((post, idx) => {
            const cover = safeUrl(post.coverImage, true);
            const ratingBlock = post.blocks.find((b) => b.type === 'rating');
            const specsBlock = post.blocks.find((b) => b.type === 'specs');
            const checklistBlock = post.blocks.find((b) => b.type === 'checklist');
            const isDragging = dragPostId === post.id;
            const isDragOver = dragPostId !== null && dragOverId === post.id && dragPostId !== post.id;
            const plateNum = `JOURNAL ${String(idx + 1).padStart(2, '0')}`;

            return (
              <article
                key={post.id}
                draggable={canEdit}
                onDragStart={(e) => {
                  if (!canEdit) return;
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', post.id);
                  setDragPostId(post.id);
                }}
                onDragOver={(e) => {
                  if (!canEdit || !dragPostId || dragPostId === post.id) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverId !== post.id) setDragOverId(post.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === post.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragPostId && dragPostId !== post.id) {
                    void reorderPosts(dragPostId, post.id);
                  }
                  setDragPostId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDragPostId(null);
                  setDragOverId(null);
                }}
                className={`ws-exhibit ${!post.published ? 'is-hidden-draft' : ''} ${
                  isDragging ? 'is-dragging' : ''
                } ${isDragOver ? 'is-drag-over' : ''}`}
                onClick={() => onOpenReader({ kind: 'post', item: post })}
              >
                {cover ? (
                  <div className="ws-media-frame">
                    <img src={cover} alt={post.title} loading="lazy" />
                    <div className="ws-media-scrim">
                      <span>{plateNum}</span>
                      <span>{post.category}</span>
                    </div>
                  </div>
                ) : (
                  <div className="ws-plate-header">
                    <span>{plateNum}</span>
                    <span>
                      {post.category} · {post.createdAt}
                    </span>
                  </div>
                )}

                <div className="ws-exhibit-body">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {canEdit && (
                        <span className="drag-handle" title="Drag to reorder" onClick={(e) => e.stopPropagation()}>
                          <GripVertical size={14} />
                        </span>
                      )}
                      <span className="badge">{post.category}</span>
                    </div>
                    {ratingBlock && ratingBlock.type === 'rating' ? (
                      <span className="badge badge-secondary">
                        <Star size={12} fill="currentColor" />
                        {ratingBlock.score}/{ratingBlock.maxScore} · {ratingBlock.status}
                      </span>
                    ) : (
                      <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        {post.createdAt}
                      </span>
                    )}
                  </div>

                  <h3 className="ws-exhibit-title">{post.title}</h3>
                  <p style={{ fontSize: '0.88rem' }}>{post.subtitle}</p>

                  {specsBlock && specsBlock.type === 'specs' && specsBlock.items.length > 0 && (
                    <div
                      className="mono"
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 10,
                        fontSize: '0.74rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {specsBlock.items.slice(0, 3).map((sp) => (
                        <span key={sp.id}>
                          {sp.label}: <strong style={{ color: 'var(--text-primary)' }}>{sp.value}</strong>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Quick Interactive Recipe/Checklist Preview right on the exhibit card */}
                  {checklistBlock && checklistBlock.type === 'checklist' && checklistBlock.items.length > 0 && (
                    <div
                      style={{
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-hairline)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--text-muted)' }} className="mono">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <CheckSquare size={12} /> {checklistBlock.title || 'Checklist'}
                        </span>
                        <span>{checklistBlock.items.length} items</span>
                      </div>
                      {checklistBlock.items.slice(0, 3).map((it) => {
                        const key = `${post.id}_${it.id}`;
                        const isChecked = inlineChecked[key] ?? it.checked;
                        return (
                          <label key={it.id} className={`checklist-row ${isChecked ? 'checked' : ''}`} style={{ fontSize: '0.82rem' }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() =>
                                setInlineChecked((prev) => ({ ...prev, [key]: !isChecked }))
                              }
                            />
                            <span>{it.text}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {post.tags.map((tag) => (
                      <span key={tag} className="tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="ws-exhibit-foot" onClick={(e) => e.stopPropagation()}>
                    {canEdit ? (
                      <>
                        <button
                          type="button"
                          className={`inline-eye-btn ${post.published ? 'is-on' : 'is-off'}`}
                          onClick={() => void savePost({ ...post, published: !post.published })}
                          title={post.published ? 'Hide post from visitors' : 'Show post to visitors'}
                          aria-label={`Toggle visibility for ${post.title}`}
                        >
                          {post.published ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => onEditPost(post)}
                          >
                            <Edit3 size={13} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => void deletePost(post.id)}
                            aria-label={`Delete ${post.title}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        style={{ color: 'var(--accent-text)', paddingLeft: 0 }}
                        onClick={() => onOpenReader({ kind: 'post', item: post })}
                      >
                        Open full journal entry →
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <p>No posts in {currentTab?.label || 'this tab'} yet.</p>
          {canEdit && currentTab && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: 14 }}
              onClick={() => onEditPost(null, { world: 'life', tabSlug: currentTab.slug })}
            >
              <Plus size={14} />
              <span>Create First {currentTab.label} Entry</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
