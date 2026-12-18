import { Eye, EyeOff, Link2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { computeSkillCounts, getRepoAllTags, matchesTags } from '../utils/skillGraph';

interface SkillLensProps {
  rightSlot?: React.ReactNode;
}

export function SkillLens({ rightSlot }: SkillLensProps) {
  const {
    data,
    canEdit,
    selectedTags,
    tagMatchMode,
    toggleTag,
    clearTags,
    setTagMatchMode,
    copyFilteredLink,
    updateSiteConfig,
  } = usePortfolio();

  const [expanded, setExpanded] = useState(false);
  const isShown = data.siteConfig.showSkillLens !== false;
  const showRepos = canEdit || data.siteConfig.showFeaturedProjects !== false;
  const showPosts = canEdit || data.siteConfig.showFeaturedPosts !== false;

  const skillCounts = useMemo(
    () =>
      computeSkillCounts(
        {
          experiences: data.experiences,
          repos: showRepos ? data.repos : [],
          posts: showPosts ? data.posts : [],
        },
        canEdit,
      ),
    [data.experiences, data.repos, data.posts, showRepos, showPosts, canEdit],
  );

  const matchSummary = useMemo(() => {
    if (selectedTags.length === 0) return null;
    const work = data.experiences.filter(
      (e) =>
        (canEdit || e.published) &&
        e.kind === 'work' &&
        matchesTags(e.tags, selectedTags, tagMatchMode),
    ).length;
    const study = data.experiences.filter(
      (e) =>
        (canEdit || e.published) &&
        e.kind === 'study' &&
        matchesTags(e.tags, selectedTags, tagMatchMode),
    ).length;
    const repos = data.repos.filter(
      (r) =>
        (canEdit || r.published) &&
        matchesTags(getRepoAllTags(r), selectedTags, tagMatchMode),
    ).length;
    const posts = data.posts.filter(
      (p) =>
        p.world === 'portfolio' &&
        (canEdit || p.published) &&
        matchesTags(p.tags, selectedTags, tagMatchMode),
    ).length;
    return { work, study, repos, posts };
  }, [data, canEdit, selectedTags, tagMatchMode]);

  if (!isShown && !canEdit) return null;

  return (
    <section
      className={`ws-control-bar ${!isShown && canEdit ? 'is-hidden-draft' : ''}`}
      aria-label="Global Skill Lens filter"
    >
      <div className="ws-lens-wrap">
        <span className="ws-lens-label">Skill Lens</span>
        <div className="skill-lens-pills">
          <button
            type="button"
            aria-pressed={selectedTags.length === 0}
            className={`tag-pill clickable ${selectedTags.length === 0 ? 'selected' : ''}`}
            onClick={clearTags}
          >
            All
          </button>
          {(expanded ? skillCounts : skillCounts.slice(0, 12)).map((sc) => {
            const isSelected = selectedTags.some(
              (t) => t.toLowerCase() === sc.tag.toLowerCase(),
            );
            return (
              <button
                key={sc.tag}
                type="button"
                aria-pressed={isSelected}
                className={`tag-pill clickable ${isSelected ? 'selected' : ''}`}
                onClick={() => toggleTag(sc.tag)}
                title={[
                  `${sc.work} Work`,
                  `${sc.study} Education`,
                  ...(showRepos ? [`${sc.repos} Repos`] : []),
                  ...(showPosts ? [`${sc.posts} Notes`] : []),
                ].join(' · ')}
              >
                <span>{sc.tag}</span>
                <span className="tag-count">{sc.total}</span>
              </button>
            );
          })}
          {skillCounts.length > 12 && (
            <button
              type="button"
              className="tag-pill clickable"
              onClick={() => setExpanded((v) => !v)}
              style={{ borderStyle: 'dashed', color: 'var(--accent-text)' }}
            >
              {expanded ? 'Show fewer' : `+${skillCounts.length - 12} more`}
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {selectedTags.length > 1 && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setTagMatchMode(tagMatchMode === 'any' ? 'all' : 'any')}
            title="Switch between matching any selected tag (OR) vs all selected tags (AND)"
          >
            {tagMatchMode === 'all' ? 'Match ALL' : 'Match ANY'}
          </button>
        )}
        {selectedTags.length > 0 && (
          <>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void copyFilteredLink()}
              title="Copy shareable filtered link"
            >
              <Link2 size={13} />
              <span>Copy Link</span>
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={clearTags}>
              <X size={13} />
              <span>Clear</span>
            </button>
          </>
        )}
        {canEdit && (
          <button
            type="button"
            className={`inline-eye-btn ${isShown ? 'is-on' : 'is-off'}`}
            onClick={() =>
              void updateSiteConfig({ ...data.siteConfig, showSkillLens: !isShown })
            }
            title={isShown ? 'Hide Skill Lens from visitors' : 'Show Skill Lens to visitors'}
            aria-label="Toggle Skill Lens visibility"
          >
            {isShown ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
        )}
        {rightSlot}
      </div>

      {matchSummary && (
        <div className="active-lens-banner">
          <span>
            <strong>
              Showing {selectedTags.join(tagMatchMode === 'all' ? ' + ' : ' / ')}:
            </strong>{' '}
            {[
              `${matchSummary.work} Work`,
              `${matchSummary.study} Education`,
              ...(showRepos ? [`${matchSummary.repos} Repos`] : []),
              ...(showPosts ? [`${matchSummary.posts} Notes`] : []),
            ].join(' · ')}
          </span>
          <span className="mono" style={{ fontSize: '0.72rem', opacity: 0.9 }}>
            URL synced
          </span>
          {skillCounts.length > 12 && (
            <button
              type="button"
              className="tag-pill clickable"
              onClick={() => setExpanded((v) => !v)}
              style={{ borderStyle: 'dashed', color: 'var(--accent-text)' }}
            >
              {expanded ? 'Show fewer' : `+${skillCounts.length - 12} more`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
