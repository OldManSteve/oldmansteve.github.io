import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  GraduationCap,
  GripVertical,
  Pin,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type {
  ExperienceItem,
  GraphEntityNode,
  PostItem,
  RepoItem,
} from '../types/content';
import { safeUrl } from '../utils/sanitize';
import { getRepoAllTags, matchesTags } from '../utils/skillGraph';
import { GithubIcon, LinkedinIcon } from './BrandIcons';
import { ExpertiseMap } from './ExpertiseMap';
import type { ReaderTarget } from './PostReaderModal';
import { SkillLens } from './SkillLens';

interface PortfolioViewProps {
  onOpenReader: (target: ReaderTarget) => void;
  onEditPost: (post: PostItem | null, defaults?: { world: 'portfolio'; tabSlug: string }) => void;
  onEditExperience: (exp: ExperienceItem | null, defaultKind?: 'work' | 'study') => void;
  onEditRepo: (repo: RepoItem) => void;
  onOpenSettings: () => void;
}

export function PortfolioView({
  onOpenReader,
  onEditPost,
  onEditExperience,
  onEditRepo,
  onOpenSettings,
}: PortfolioViewProps) {
  const {
    data,
    canEdit,
    portfolioTab,
    selectedTags,
    tagMatchMode,
    syncingRepos,
    setPortfolioTab,
    toggleTag,
    updateSiteConfig,
    saveExperience,
    deleteExperience,
    saveRepo,
    savePost,
    deletePost,
    reorderExperiences,
    reorderRepos,
    reorderPosts,
    syncGithubRepos,
  } = usePortfolio();

  const showExpertiseMap = data.siteConfig.showExpertiseMap !== false;
  const showFeaturedProjects = data.siteConfig.showFeaturedProjects !== false;
  const showFeaturedPosts = data.siteConfig.showFeaturedPosts !== false;
  const showResumeButton = data.siteConfig.showResumeButton !== false;
  const showLinkedinButton = data.siteConfig.showLinkedinButton !== false;

  const [blogCategory, setBlogCategory] = useState<string>('All');
  const [bottomPanel, setBottomPanel] = useState<'credentials' | 'map'>('credentials');
  const [careerSubView, setCareerSubView] = useState<'journey' | 'map'>(() => {
    const viewParam = new URLSearchParams(window.location.search).get('view');
    return viewParam === 'map' ? 'map' : 'journey';
  });
  const effectiveCareerSubView: 'journey' | 'map' =
    !canEdit && !showExpertiseMap ? 'journey' : careerSubView;
  const [repoRailIdx, setRepoRailIdx] = useState<number>(1);
  const [postRailIdx, setPostRailIdx] = useState<number>(1);
  const [dragState, setDragState] = useState<{
    group: 'work' | 'study' | 'repo' | 'post';
    id: string;
  } | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [pendingExpId, setPendingExpId] = useState<string | null>(null);
  const [highlightedExpId, setHighlightedExpId] = useState<string | null>(null);

  const repoRailRef = useRef<HTMLDivElement | null>(null);
  const postRailRef = useRef<HTMLDivElement | null>(null);

  const jumpToExperience = (expId: string) => {
    setCareerSubView('journey');
    setPendingExpId(expId);
    setPortfolioTab('experience');
  };

  useEffect(() => {
    if (portfolioTab !== 'experience' || effectiveCareerSubView !== 'journey' || !pendingExpId) {
      return;
    }
    const targetId = pendingExpId;
    let raf1 = 0;
    let raf2 = 0;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const el = document.getElementById(`exp-card-${targetId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setHighlightedExpId(targetId);
        }
        setPendingExpId(null);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [portfolioTab, effectiveCareerSubView, pendingExpId]);

  useEffect(() => {
    if (!highlightedExpId) return;
    const timer = window.setTimeout(() => setHighlightedExpId(null), 1800);
    return () => window.clearTimeout(timer);
  }, [highlightedExpId]);

  const visibleExperiences = useMemo(
    () =>
      data.experiences.filter(
        (e) => (canEdit || e.published) && matchesTags(e.tags, selectedTags, tagMatchMode),
      ),
    [data.experiences, canEdit, selectedTags, tagMatchMode],
  );

  const workItems = useMemo(
    () => visibleExperiences.filter((e) => e.kind === 'work'),
    [visibleExperiences],
  );
  const studyItems = useMemo(
    () => visibleExperiences.filter((e) => e.kind === 'study'),
    [visibleExperiences],
  );

  const visibleRepos = useMemo(
    () =>
      data.repos.filter(
        (r) =>
          (canEdit || r.published) &&
          matchesTags(getRepoAllTags(r), selectedTags, tagMatchMode),
      ),
    [data.repos, canEdit, selectedTags, tagMatchMode],
  );

  const portfolioPosts = useMemo(
    () =>
      data.posts.filter(
        (p) =>
          p.world === 'portfolio' &&
          (canEdit || p.published) &&
          matchesTags(p.tags, selectedTags, tagMatchMode),
      ),
    [data.posts, canEdit, selectedTags, tagMatchMode],
  );

  const blogCategories = useMemo(() => {
    const base = ['All', 'Project', 'New Learning', 'News'];
    const extras = Array.from(
      new Set(
        data.posts
          .filter((p) => p.world === 'portfolio' && (canEdit || p.published))
          .map((p) => p.category),
      ),
    ).filter((c) => !base.includes(c));
    return [...base, ...extras];
  }, [data.posts, canEdit]);

  const filteredBlogPosts = useMemo(
    () => portfolioPosts.filter((p) => blogCategory === 'All' || p.category === blogCategory),
    [portfolioPosts, blogCategory],
  );

  const scrollRail = (el: HTMLDivElement | null, dir: -1 | 1) => {
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientWidth * 0.68));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const syncRailCounter = (
    el: HTMLDivElement,
    total: number,
    setter: (v: number) => void,
  ) => {
    if (total <= 1) {
      setter(1);
      return;
    }
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    const ratio = el.scrollLeft / maxScroll;
    const idx = Math.min(total, Math.max(1, Math.round(ratio * (total - 1)) + 1));
    setter(idx);
  };

  const handleMapEntityClick = (entity: GraphEntityNode) => {
    if (entity.kind === 'work' || entity.kind === 'study') {
      jumpToExperience(entity.id);
      return;
    }
    if (entity.kind === 'repo') {
      const repo = data.repos.find((r) => r.id === entity.id);
      if (repo) onOpenReader({ kind: 'repo', item: repo });
      return;
    }
    const post = data.posts.find((p) => p.id === entity.id);
    if (post) onOpenReader({ kind: 'post', item: post });
  };

  const resumeUrl = safeUrl(data.siteConfig.resumePdfUrl);
  const linkedinUrl = safeUrl(data.siteConfig.linkedinUrl);
  const githubProfileUrl = data.siteConfig.githubUsername
    ? `https://github.com/${encodeURIComponent(data.siteConfig.githubUsername)}`
    : null;

  const currentRole = data.experiences.find((e) => e.kind === 'work' && e.published);

  const makeDragProps = (group: 'work' | 'study' | 'repo' | 'post', id: string) => {
    if (!canEdit) return {};
    return {
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
        setDragState({ group, id });
      },
      onDragOver: (e: React.DragEvent) => {
        if (!dragState || dragState.group !== group || dragState.id === id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverId !== id) setDragOverId(id);
      },
      onDragLeave: () => {
        if (dragOverId === id) setDragOverId(null);
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        if (dragState && dragState.group === group && dragState.id !== id) {
          if (group === 'work' || group === 'study') {
            void reorderExperiences(dragState.id, id);
          } else if (group === 'repo') {
            void reorderRepos(dragState.id, id);
          } else {
            void reorderPosts(dragState.id, id);
          }
        }
        setDragState(null);
        setDragOverId(null);
      },
      onDragEnd: () => {
        setDragState(null);
        setDragOverId(null);
      },
    };
  };

  const renderRepoExhibit = (repo: RepoItem, idx: number, asRailCard: boolean) => {
    const tags = getRepoAllTags(repo);
    const cover = safeUrl(repo.coverImage, true);
    const repoLink = safeUrl(repo.htmlUrl);
    const demoLink = safeUrl(repo.homepage);
    const isDragging = dragState?.group === 'repo' && dragState.id === repo.id;
    const isDragOver = dragState?.group === 'repo' && dragOverId === repo.id;
    const plateNum = `EXHIBIT ${String(idx + 1).padStart(2, '0')}`;

    return (
      <article
        key={repo.id}
        {...makeDragProps('repo', repo.id)}
        className={`${asRailCard ? 'ws-exhibit' : 'bento-card interactive'} ${
          !repo.published ? 'is-hidden-draft' : ''
        } ${isDragging ? 'is-dragging' : ''} ${isDragOver ? 'is-drag-over' : ''}`}
        onClick={() => onOpenReader({ kind: 'repo', item: repo })}
      >
        {cover ? (
          <div className={asRailCard ? 'ws-media-frame' : 'bento-card-media'}>
            <img src={cover} alt={repo.name} loading="lazy" />
            {asRailCard && (
              <div className="ws-media-scrim">
                <span>{plateNum}</span>
                <span>{repo.language || 'REPOSITORY'}</span>
              </div>
            )}
          </div>
        ) : asRailCard ? (
          <div className="ws-plate-header">
            <span>{plateNum}</span>
            <span>{repo.language || 'REPOSITORY'}</span>
          </div>
        ) : null}

        <div className={asRailCard ? 'ws-exhibit-body' : undefined}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {canEdit && (
                <span className="drag-handle" title="Drag to reorder" onClick={(e) => e.stopPropagation()}>
                  <GripVertical size={14} />
                </span>
              )}
              {repo.language && <span className="badge">{repo.language}</span>}
              {repo.pinned && (
                <span className="badge badge-secondary">
                  <Pin size={11} /> Pinned
                </span>
              )}
            </div>
            <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Star size={12} /> {repo.stars}
            </span>
          </div>

          <h3 className={asRailCard ? 'ws-exhibit-title' : undefined} style={!asRailCard ? { marginTop: 10 } : undefined}>
            {repo.name}
          </h3>
          <p style={{ fontSize: '0.88rem', marginTop: asRailCard ? 0 : 6 }}>{repo.description}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: asRailCard ? 4 : 12 }}>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`tag-pill clickable ${
                  selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase()) ? 'selected' : ''
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleTag(tag);
                }}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="ws-exhibit-foot" style={!asRailCard ? { marginTop: 16 } : undefined}>
            <div style={{ display: 'flex', gap: 8 }}>
              {repoLink && (
                <a
                  href={repoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                  onClick={(e) => e.stopPropagation()}
                >
                  <GithubIcon size={13} />
                  <span>Code</span>
                </a>
              )}
              {demoLink && (
                <a
                  href={demoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm btn-ghost"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink size={13} />
                  <span>Demo</span>
                </a>
              )}
            </div>

            {canEdit ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={`inline-eye-btn ${repo.published ? 'is-on' : 'is-off'}`}
                  onClick={() => void saveRepo({ ...repo, published: !repo.published })}
                  title={repo.published ? 'Hide repo from visitors' : 'Show repo to visitors'}
                  aria-label={`Toggle visibility for ${repo.name}`}
                >
                  {repo.published ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => onEditRepo(repo)}
                  aria-label={`Edit repo ${repo.name}`}
                >
                  <Edit3 size={13} />
                </button>
              </div>
            ) : (
              <span style={{ fontSize: '0.78rem', color: 'var(--accent-text)', fontWeight: 600 }}>
                {repo.blocks.length > 0 ? 'Read study →' : 'Inspect →'}
              </span>
            )}
          </div>
        </div>
      </article>
    );
  };

  const renderPostExhibit = (post: PostItem, idx: number, asRailCard: boolean) => {
    const cover = safeUrl(post.coverImage, true);
    const isDragging = dragState?.group === 'post' && dragState.id === post.id;
    const isDragOver = dragState?.group === 'post' && dragOverId === post.id;
    const noteNum = `NOTE ${String(idx + 1).padStart(2, '0')}`;

    return (
      <article
        key={post.id}
        {...makeDragProps('post', post.id)}
        className={`${asRailCard ? 'ws-exhibit' : 'bento-card interactive'} ${
          !post.published ? 'is-hidden-draft' : ''
        } ${isDragging ? 'is-dragging' : ''} ${isDragOver ? 'is-drag-over' : ''}`}
        onClick={() => onOpenReader({ kind: 'post', item: post })}
      >
        {cover ? (
          <div className={asRailCard ? 'ws-media-frame' : 'bento-card-media'}>
            <img src={cover} alt={post.title} loading="lazy" />
            {asRailCard && (
              <div className="ws-media-scrim">
                <span>{noteNum}</span>
                <span>{post.category}</span>
              </div>
            )}
          </div>
        ) : asRailCard ? (
          <div className="ws-plate-header">
            <span>{noteNum}</span>
            <span>
              {post.createdAt ? `${post.category} · ${post.createdAt}` : post.category}
            </span>
          </div>
        ) : null}

        <div className={asRailCard ? 'ws-exhibit-body' : undefined}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {canEdit && (
                <span className="drag-handle" title="Drag to reorder" onClick={(e) => e.stopPropagation()}>
                  <GripVertical size={14} />
                </span>
              )}
              <span className="badge">{post.category}</span>
            </div>
            {post.createdAt && (
              <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                {post.createdAt}
              </span>
            )}
          </div>

          <h3 className={asRailCard ? 'ws-exhibit-title' : undefined} style={!asRailCard ? { marginTop: 10 } : undefined}>
            {post.title}
          </h3>
          <p style={{ fontSize: '0.88rem', marginTop: asRailCard ? 0 : 6 }}>{post.subtitle}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: asRailCard ? 4 : 12 }}>
            {post.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`tag-pill clickable ${
                  selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase()) ? 'selected' : ''
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleTag(tag);
                }}
              >
                {tag}
              </button>
            ))}
          </div>

          {canEdit && (
            <div className="ws-exhibit-foot" style={!asRailCard ? { marginTop: 16 } : undefined} onClick={(e) => e.stopPropagation()}>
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
            </div>
          )}
        </div>
      </article>
    );
  };

  const renderExperienceCard = (exp: ExperienceItem) => {
    const group = exp.kind;
    const isDragging = dragState?.group === group && dragState.id === exp.id;
    const isDragOver = dragState?.group === group && dragOverId === exp.id;
    const isHighlighted = highlightedExpId === exp.id;
    return (
      <article
        key={exp.id}
        id={`exp-card-${exp.id}`}
        {...makeDragProps(group, exp.id)}
        className={`bento-card timeline-item ${!exp.published ? 'is-hidden-draft' : ''} ${
          isDragging ? 'is-dragging' : ''
        } ${isDragOver ? 'is-drag-over' : ''}`}
        style={{
          scrollMarginTop: 124,
          ...(isHighlighted
            ? {
                borderColor: 'var(--accent)',
                boxShadow: '0 0 0 2px var(--accent-soft), var(--shadow-card-hover)',
              }
            : {}),
        }}
      >
        <span className="timeline-dot" aria-hidden="true" />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {canEdit && (
                <span className="drag-handle" title="Drag to reorder">
                  <GripVertical size={14} />
                </span>
              )}
              <span className={`badge ${exp.kind === 'study' ? 'badge-secondary' : ''}`}>
                {exp.badgeLabel || (exp.kind === 'work' ? 'Work Experience' : 'Education')}
              </span>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {exp.location ? `${exp.period} · ${exp.location}` : exp.period}
              </span>
            </div>
            <h3 style={{ marginTop: 10, fontSize: '1.22rem' }}>{exp.title}</h3>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--accent-text)', marginTop: 2 }}>
              {exp.organization}
            </div>
          </div>

          {canEdit && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className={`inline-eye-btn ${exp.published ? 'is-on' : 'is-off'}`}
                onClick={() => void saveExperience({ ...exp, published: !exp.published })}
                title={exp.published ? 'Hide entry from visitors' : 'Show entry to visitors'}
                aria-label={`Toggle visibility for ${exp.title}`}
              >
                {exp.published ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => onEditExperience(exp)}
              >
                <Edit3 size={13} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                onClick={() => void deleteExperience(exp.id)}
                aria-label={`Delete ${exp.title}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>

        <p style={{ marginTop: 10, fontSize: '0.9rem' }}>{exp.summary}</p>

        {exp.highlights.length > 0 && (
          <ul style={{ margin: '12px 0 0', paddingLeft: 18, listStyleType: 'disc', color: 'var(--text-secondary)', fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {exp.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
          {exp.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`tag-pill clickable ${
                selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase()) ? 'selected' : ''
              }`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </article>
    );
  };

  return (
    <div className="section-stack">
      {/* =====================================================================
          VIEW 1: EXHIBIT GALLERY (OVERVIEW)
         ===================================================================== */}
      {portfolioTab === 'overview' && (
        <>
          {/* Warm Stationery Intro Band */}
          <section className="ws-intro-band" aria-label="Introduction">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="section-kicker" style={{ marginBottom: 0 }}>
                  {data.siteConfig.subheadline}
                </span>
                {canEdit && (
                  <button type="button" className="btn btn-sm" onClick={onOpenSettings}>
                    <Edit3 size={12} />
                    <span>Edit Profile</span>
                  </button>
                )}
              </div>
              <h1 className="ws-hero-title">{data.siteConfig.headline}</h1>
              <p className="ws-hero-lead">{data.siteConfig.bio}</p>
            </div>

            <aside className="ws-status-card" aria-label="Current role and links">
              <span className="section-kicker" style={{ marginBottom: 0 }}>
                Currently
              </span>
              <div className="ws-status-value">
                {currentRole
                  ? `${currentRole.title} at ${currentRole.organization}`
                  : data.siteConfig.subheadline}
              </div>
              <div className="ws-social-row">
                {resumeUrl && (showResumeButton || canEdit) && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, opacity: showResumeButton ? 1 : 0.45 }}>
                    <a
                      id="download-resume-btn"
                      href={resumeUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                    >
                      <Download size={13} />
                      <span>Resume PDF</span>
                    </a>
                    {canEdit && (
                      <button
                        type="button"
                        className={`inline-eye-btn ${showResumeButton ? 'is-on' : 'is-off'}`}
                        onClick={() =>
                          void updateSiteConfig({
                            ...data.siteConfig,
                            showResumeButton: !showResumeButton,
                          })
                        }
                        title={showResumeButton ? 'Hide Resume button' : 'Show Resume button'}
                        aria-label="Toggle Resume button visibility"
                      >
                        {showResumeButton ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                    )}
                  </div>
                )}

                {githubProfileUrl && (
                  <a
                    href={githubProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm"
                  >
                    <GithubIcon size={13} />
                    <span>GitHub</span>
                  </a>
                )}

                {linkedinUrl && (showLinkedinButton || canEdit) && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, opacity: showLinkedinButton ? 1 : 0.45 }}>
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm"
                    >
                      <LinkedinIcon size={13} />
                      <span>LinkedIn</span>
                    </a>
                    {canEdit && (
                      <button
                        type="button"
                        className={`inline-eye-btn ${showLinkedinButton ? 'is-on' : 'is-off'}`}
                        onClick={() =>
                          void updateSiteConfig({
                            ...data.siteConfig,
                            showLinkedinButton: !showLinkedinButton,
                          })
                        }
                        title={showLinkedinButton ? 'Hide LinkedIn button' : 'Show LinkedIn button'}
                        aria-label="Toggle LinkedIn button visibility"
                      >
                        {showLinkedinButton ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </aside>
          </section>

          {/* Compact Skill Lens Control Bar */}
          <SkillLens />

          {/* Signature Horizontal Scroll-Snap Exhibit Rail — Curated GitHub Projects */}
          {(showFeaturedProjects || canEdit) &&
            (canEdit || visibleRepos.length > 0 || selectedTags.length > 0) && (
            <section className={!showFeaturedProjects ? 'section-hidden-draft' : undefined}>
              <div className="ws-rail-header">
                <div>
                  <div className="section-kicker">
                    {canEdit && visibleRepos.length > 0 && visibleRepos.every((r) => !r.published)
                      ? `Auto-Synced from @${data.siteConfig.githubUsername} · Hidden Drafts Until Enabled`
                      : 'Featured Exhibits · Scroll Horizontally'}
                  </div>
                  <h2>Curated GitHub Projects</h2>
                </div>

                <div className="ws-rail-nav">
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        className={`inline-eye-btn ${showFeaturedProjects ? 'is-on' : 'is-off'}`}
                        onClick={() =>
                          void updateSiteConfig({
                            ...data.siteConfig,
                            showFeaturedProjects: !showFeaturedProjects,
                          })
                        }
                        title={showFeaturedProjects ? 'Hide section from visitors' : 'Show section to visitors'}
                        aria-label="Toggle Curated GitHub Projects section visibility"
                      >
                        {showFeaturedProjects ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={syncingRepos}
                        onClick={() => void syncGithubRepos()}
                      >
                        <RefreshCw size={13} />
                        <span>{syncingRepos ? 'Syncing…' : 'Sync GitHub'}</span>
                      </button>
                    </>
                  )}

                  {visibleRepos.length > 0 && (
                    <>
                      <span className="ws-progress-readout">
                        {String(Math.min(repoRailIdx, visibleRepos.length)).padStart(2, '0')} /{' '}
                        {String(visibleRepos.length).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        className="btn btn-icon"
                        onClick={() => scrollRail(repoRailRef.current, -1)}
                        aria-label="Previous project exhibit"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-icon"
                        onClick={() => scrollRail(repoRailRef.current, 1)}
                        aria-label="Next project exhibit"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {visibleRepos.length > 0 ? (
                <div
                  ref={repoRailRef}
                  className="ws-rail"
                  tabIndex={0}
                  aria-label="Curated GitHub Projects horizontal exhibit rail"
                  onScroll={(e) =>
                    syncRailCounter(e.currentTarget, visibleRepos.length, setRepoRailIdx)
                  }
                >
                  {visibleRepos.map((repo, idx) => renderRepoExhibit(repo, idx, true))}
                </div>
              ) : (
                <div className="empty-state">
                  No repositories match your active Skill Lens tags.
                </div>
              )}
            </section>
          )}

          {/* Secondary Horizontal Rail — Projects, News & New Learnings */}
          {(showFeaturedPosts || canEdit) && (
            <section className={!showFeaturedPosts ? 'section-hidden-draft' : undefined}>
              <div className="ws-rail-header">
                <div>
                  <div className="section-kicker">Field Notes &amp; Essays</div>
                  <h2>Projects, News &amp; New Learnings</h2>
                </div>

                <div className="ws-rail-nav">
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        className={`inline-eye-btn ${showFeaturedPosts ? 'is-on' : 'is-off'}`}
                        onClick={() =>
                          void updateSiteConfig({
                            ...data.siteConfig,
                            showFeaturedPosts: !showFeaturedPosts,
                          })
                        }
                        title={showFeaturedPosts ? 'Hide writing section from visitors' : 'Show writing section to visitors'}
                        aria-label="Toggle Projects, News and Learnings section visibility"
                      >
                        {showFeaturedPosts ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                      <button
                        id="overview-new-post-btn"
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          onEditPost(null, { world: 'portfolio', tabSlug: 'blog' })
                        }
                      >
                        <Plus size={14} />
                        <span>New Post</span>
                      </button>
                    </>
                  )}

                  {portfolioPosts.length > 0 && (
                    <>
                      <span className="ws-progress-readout">
                        {String(Math.min(postRailIdx, portfolioPosts.length)).padStart(2, '0')} /{' '}
                        {String(portfolioPosts.length).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        className="btn btn-icon"
                        onClick={() => scrollRail(postRailRef.current, -1)}
                        aria-label="Previous note exhibit"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-icon"
                        onClick={() => scrollRail(postRailRef.current, 1)}
                        aria-label="Next note exhibit"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {portfolioPosts.length > 0 ? (
                <div
                  ref={postRailRef}
                  className="ws-rail"
                  tabIndex={0}
                  aria-label="Technical writing horizontal exhibit rail"
                  onScroll={(e) =>
                    syncRailCounter(e.currentTarget, portfolioPosts.length, setPostRailIdx)
                  }
                >
                  {portfolioPosts.map((post, idx) => renderPostExhibit(post, idx, true))}
                </div>
              ) : (
                <div className="empty-state">No notes match your active Skill Lens tags.</div>
              )}
            </section>
          )}

          {(canEdit || showFeaturedProjects || showFeaturedPosts) && <hr className="ws-divider" />}

          {/* Connected Credentials Strip + 1-Click Inline Interactive Skill Map */}
          <section aria-label="Connected Work, Degree, and Skill Map">
            <div className="section-header" style={{ marginBottom: 16 }}>
              <div>
                <div className="section-kicker">Connected Credentials</div>
                <h2>Work, Education &amp; Expertise Map</h2>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {(showExpertiseMap || canEdit) && (
                  <div className="world-switcher">
                    <button
                      type="button"
                      className={`world-btn ${bottomPanel === 'credentials' ? 'active' : ''}`}
                      onClick={() => setBottomPanel('credentials')}
                    >
                      Work &amp; Education ({visibleExperiences.length})
                    </button>
                    <button
                      type="button"
                      className={`world-btn ${bottomPanel === 'map' ? 'active' : ''}`}
                      onClick={() => setBottomPanel('map')}
                    >
                      Interactive Skill Map
                    </button>
                  </div>
                )}

                {canEdit && (
                  <button
                    type="button"
                    className={`inline-eye-btn ${showExpertiseMap ? 'is-on' : 'is-off'}`}
                    onClick={() =>
                      void updateSiteConfig({
                        ...data.siteConfig,
                        showExpertiseMap: !showExpertiseMap,
                      })
                    }
                    title={
                      showExpertiseMap
                        ? 'Hide Interactive Skill Map from visitors'
                        : 'Show Interactive Skill Map to visitors'
                    }
                    aria-label="Toggle Interactive Skill Map visibility"
                  >
                    {showExpertiseMap ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    setCareerSubView('journey');
                    setPortfolioTab('experience');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <span>Full Career Journal</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            {bottomPanel === 'map' && (showExpertiseMap || canEdit) ? (
              <div className={!showExpertiseMap ? 'section-hidden-draft' : undefined}>
                <ExpertiseMap onSelectEntity={handleMapEntityClick} />
              </div>
            ) : visibleExperiences.length > 0 ? (
              <div className="proof-strip-grid">
                {visibleExperiences.slice(0, 6).map((exp) => (
                  <article
                    key={exp.id}
                    className={`ws-proof-card ${!exp.published ? 'is-hidden-draft' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => jumpToExperience(exp.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span className={`badge ${exp.kind === 'study' ? 'badge-secondary' : ''}`}>
                        {exp.badgeLabel || (exp.kind === 'work' ? 'Work' : 'Education')}
                      </span>
                      <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {exp.period}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.08rem', marginTop: 2 }}>{exp.title}</h3>
                    <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--accent-text)' }}>
                      {exp.organization}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 'auto', paddingTop: 6 }}>
                      {exp.tags.slice(0, 4).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className={`tag-pill clickable ${
                            selectedTags.some((t) => t.toLowerCase() === tag.toLowerCase())
                              ? 'selected'
                              : ''
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTag(tag);
                          }}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                No work or degree entries match the active Skill Lens tags.
              </div>
            )}
          </section>
        </>
      )}

      {/* =====================================================================
          VIEW 2: CAREER JOURNAL (EXPERIENCE, DEGREE & FULL EXPERTISE MAP)
         ===================================================================== */}
      {portfolioTab === 'experience' && (
        <>
          <SkillLens />

          <div className="section-header" style={{ alignItems: 'center' }}>
            <div>
              <div className="section-kicker">Career Journal &amp; Resume</div>
              <h1>Work, Education &amp; Expertise</h1>
            </div>

            {(showExpertiseMap || canEdit) && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <div className="world-switcher" role="tablist" aria-label="Career Journal view">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveCareerSubView === 'journey'}
                    className={`world-btn ${effectiveCareerSubView === 'journey' ? 'active' : ''}`}
                    onClick={() => setCareerSubView('journey')}
                  >
                    Career Journey
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveCareerSubView === 'map'}
                    className={`world-btn ${effectiveCareerSubView === 'map' ? 'active' : ''}`}
                    onClick={() => setCareerSubView('map')}
                  >
                    Skills Map
                  </button>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    className={`inline-eye-btn ${showExpertiseMap ? 'is-on' : 'is-off'}`}
                    onClick={() =>
                      void updateSiteConfig({
                        ...data.siteConfig,
                        showExpertiseMap: !showExpertiseMap,
                      })
                    }
                    title={
                      showExpertiseMap
                        ? 'Hide Skills Map from visitors'
                        : 'Show Skills Map to visitors'
                    }
                    aria-label="Toggle Skills Map visibility"
                  >
                    {showExpertiseMap ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {resumeUrl && (
                <a href={resumeUrl} download target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                  <Download size={14} />
                  <span>Download Resume PDF</span>
                </a>
              )}
              {linkedinUrl && (
                <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">
                  <LinkedinIcon size={14} />
                  <span>LinkedIn</span>
                </a>
              )}
              {canEdit && (
                <button type="button" className="btn btn-sm" onClick={onOpenSettings}>
                  <Edit3 size={13} />
                  <span>Edit Links / PDF</span>
                </button>
              )}
            </div>
          </div>

          {effectiveCareerSubView === 'map' && (showExpertiseMap || canEdit) && (
            <div className={!showExpertiseMap ? 'section-hidden-draft' : undefined}>
              <ExpertiseMap onSelectEntity={handleMapEntityClick} />
            </div>
          )}

          {effectiveCareerSubView === 'journey' && (
          <>
          <section>
            <div className="section-header" style={{ marginBottom: 14 }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Briefcase size={18} style={{ color: 'var(--accent)' }} />
                <span>Work Experience ({workItems.length})</span>
              </h2>
              {canEdit && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onEditExperience(null, 'work')}
                >
                  <Plus size={14} />
                  <span>Add Work Role</span>
                </button>
              )}
            </div>
            {workItems.length > 0 ? (
              <div className="timeline-list">{workItems.map(renderExperienceCard)}</div>
            ) : (
              <div className="empty-state">No work experience matches the active Skill Lens.</div>
            )}
          </section>

          <section>
            <div className="section-header" style={{ marginBottom: 14 }}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <GraduationCap size={18} style={{ color: 'var(--accent-secondary)' }} />
                <span>Education &amp; Certifications ({studyItems.length})</span>
              </h2>
              {canEdit && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onEditExperience(null, 'study')}
                >
                  <Plus size={14} />
                  <span>Add Degree / Study</span>
                </button>
              )}
            </div>
            {studyItems.length > 0 ? (
              <div className="timeline-list">{studyItems.map(renderExperienceCard)}</div>
            ) : (
              <div className="empty-state">No study entries match the active Skill Lens.</div>
            )}
          </section>

          {data.siteConfig.skillGroups && data.siteConfig.skillGroups.length > 0 && (
            <section aria-label="Technical Skills and Spoken Languages">
              <div className="section-header" style={{ marginBottom: 14 }}>
                <h2>Technical Skills &amp; Languages</h2>
              </div>
              <div className="bento-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.siteConfig.skillGroups.map((group) => (
                  <div
                    key={group.label}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(160px, 210px) 1fr',
                      gap: '6px 16px',
                      fontSize: '0.88rem',
                      paddingBottom: 8,
                      borderBottom: '1px solid var(--border-hairline)',
                    }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>{group.label}</strong>
                    <span style={{ color: 'var(--text-secondary)' }}>{group.items}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
          </>
          )}
        </>
      )}

      {/* =====================================================================
          VIEW 3: PROJECTS & REPOS ARCHIVE
         ===================================================================== */}
      {portfolioTab === 'projects' && (
        <>
          <SkillLens />

          <div className="section-header">
            <div>
              <div className="section-kicker">Auto-Synced &amp; Curated</div>
              <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FolderGit2 size={24} style={{ color: 'var(--accent)' }} />
                <span>GitHub Repositories ({visibleRepos.length})</span>
              </h1>
            </div>
            {canEdit && (
              <button
                id="sync-github-repos-btn"
                type="button"
                className="btn btn-primary btn-sm"
                disabled={syncingRepos}
                onClick={() => void syncGithubRepos()}
              >
                <RefreshCw size={14} />
                <span>
                  {syncingRepos
                    ? 'Syncing…'
                    : `Sync @${data.siteConfig.githubUsername} from GitHub`}
                </span>
              </button>
            )}
          </div>

          {visibleRepos.length > 0 ? (
            <div className="card-grid-2">
              {visibleRepos.map((repo, idx) => renderRepoExhibit(repo, idx, false))}
            </div>
          ) : selectedTags.length > 0 ? (
            <div className="empty-state">
              No repositories match your active Skill Lens filter.
            </div>
          ) : (
            <div className="empty-state">
              <p>Curated repository writeups are being prepared.</p>
              {githubProfileUrl && (
                <a
                  href={githubProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-sm"
                  style={{ marginTop: 14 }}
                >
                  <GithubIcon size={14} />
                  <span>Browse @{data.siteConfig.githubUsername} on GitHub</span>
                </a>
              )}
            </div>
          )}
        </>
      )}

      {/* =====================================================================
          VIEW 4: NOTES & ESSAYS ARCHIVE
         ===================================================================== */}
      {portfolioTab === 'blog' && (
        <>
          <SkillLens />

          <div className="section-header">
            <div>
              <div className="section-kicker">Articles &amp; Studio Notes</div>
              <h1>Projects, News &amp; Learnings</h1>
            </div>
            {canEdit && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onEditPost(null, { world: 'portfolio', tabSlug: 'blog' })}
              >
                <Plus size={14} />
                <span>New Portfolio Post</span>
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {blogCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`tag-pill clickable ${blogCategory === cat ? 'selected' : ''}`}
                onClick={() => setBlogCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredBlogPosts.length > 0 ? (
            <div className="card-grid-2">
              {filteredBlogPosts.map((post, idx) => renderPostExhibit(post, idx, false))}
            </div>
          ) : (
            <div className="empty-state">
              No posts found for this category and tag combination.
            </div>
          )}
        </>
      )}
    </div>
  );
}
