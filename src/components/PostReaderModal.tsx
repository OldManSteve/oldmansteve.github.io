import { Calendar, Edit3, ExternalLink, Star, X } from 'lucide-react';
import { GithubIcon } from './BrandIcons';
import { useEffect } from 'react';
import type { PostItem, RepoItem } from '../types/content';
import { getRepoAllTags } from '../utils/skillGraph';
import { safeUrl } from '../utils/sanitize';
import { BlockRenderer } from './BlockRenderer';

export type ReaderTarget =
  | { kind: 'post'; item: PostItem }
  | { kind: 'repo'; item: RepoItem };

interface PostReaderModalProps {
  target: ReaderTarget | null;
  canEdit: boolean;
  onClose: () => void;
  onSelectTag: (tag: string) => void;
  onEditPost: (post: PostItem) => void;
  onEditRepo: (repo: RepoItem) => void;
}

export function PostReaderModal({
  target,
  canEdit,
  onClose,
  onSelectTag,
  onEditPost,
  onEditRepo,
}: PostReaderModalProps) {
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  if (!target) return null;

  const isPost = target.kind === 'post';
  const title = isPost ? target.item.title : target.item.name;
  const subtitle = isPost ? target.item.subtitle : target.item.description;
  const cover = safeUrl(target.item.coverImage, true);
  const tags = isPost ? target.item.tags : getRepoAllTags(target.item);
  const dateLabel = isPost ? target.item.createdAt : target.item.updatedAt;
  const blocks = target.item.blocks;
  const repoUrl = !isPost ? safeUrl(target.item.htmlUrl) : null;
  const demoUrl = !isPost ? safeUrl(target.item.homepage) : null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge">
              {isPost ? target.item.category : target.item.language || 'GitHub Repo'}
            </span>
            {dateLabel && (
              <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={12} />
                {dateLabel}
              </span>
            )}
            {!isPost && (
              <span className="badge badge-muted">
                <Star size={12} /> {target.item.stars}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {canEdit && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onClose();
                  if (isPost) onEditPost(target.item);
                  else onEditRepo(target.item);
                }}
              >
                <Edit3 size={14} />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-icon btn-ghost"
              onClick={onClose}
              aria-label="Close reader"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {cover && (
            <figure className="block-figure" style={{ marginBottom: 22 }}>
              <img src={cover} alt={title} />
            </figure>
          )}

          <h1 style={{ fontSize: 'clamp(1.55rem, 3vw, 2.2rem)' }}>{title}</h1>
          {subtitle && (
            <p style={{ marginTop: 10, fontSize: '1.02rem', lineHeight: 1.65 }}>{subtitle}</p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 16 }}>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="tag-pill clickable"
                onClick={() => {
                  onSelectTag(tag);
                  onClose();
                }}
                title={`Filter portfolio by ${tag}`}
              >
                {tag}
              </button>
            ))}
          </div>

          {!isPost && (repoUrl || demoUrl) && (
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              {repoUrl && (
                <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                  <GithubIcon size={14} />
                  <span>View on GitHub</span>
                </a>
              )}
              {demoUrl && (
                <a href={demoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">
                  <ExternalLink size={14} />
                  <span>Live Demo</span>
                </a>
              )}
            </div>
          )}

          <hr
            style={{
              border: 'none',
              borderTop: '1px solid var(--border-hairline)',
              margin: '22px 0',
            }}
          />

          <BlockRenderer blocks={blocks} />
        </div>
      </div>
    </div>
  );
}
