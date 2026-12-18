import { ArrowRight, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type { GraphEntityNode, SkillCount } from '../types/content';
import {
  buildExpertiseGraph,
  computeSkillCounts,
  parseResumeSkillGroups,
} from '../utils/skillGraph';

interface ExpertiseMapProps {
  onSelectEntity: (entity: GraphEntityNode) => void;
  embedded?: boolean;
}

interface SkillCluster {
  key: string;
  label: string;
  skills: SkillCount[];
  totalResumeInCategory?: number;
}

interface RenderedEdge {
  id: string;
  entityId: string;
  clusterKey: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  active: boolean;
  dimmed: boolean;
}

const KIND_LABELS: Record<GraphEntityNode['kind'], string> = {
  work: 'WORK',
  study: 'EDU',
  repo: 'REPO',
  post: 'POST',
};

export function ExpertiseMap({ onSelectEntity, embedded = false }: ExpertiseMapProps) {
  const { data, canEdit, selectedTags, toggleTag } = usePortfolio();
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null);
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showAllInFocus, setShowAllInFocus] = useState<boolean>(false);
  const [edges, setEdges] = useState<RenderedEdge[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const expRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const clusterRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const scopedData = useMemo(
    () => ({
      experiences: data.experiences,
      repos: canEdit || data.siteConfig.showFeaturedProjects !== false ? data.repos : [],
      posts: canEdit || data.siteConfig.showFeaturedPosts !== false ? data.posts : [],
    }),
    [
      data.experiences,
      data.repos,
      data.posts,
      data.siteConfig.showFeaturedProjects,
      data.siteConfig.showFeaturedPosts,
      canEdit,
    ],
  );

  const resumeCategories = useMemo(
    () => parseResumeSkillGroups(data.siteConfig.skillGroups),
    [data.siteConfig.skillGroups],
  );

  const allCounts = useMemo(
    () => computeSkillCounts(scopedData, canEdit),
    [scopedData, canEdit],
  );

  const countByKey = useMemo(
    () => new Map(allCounts.map((c) => [c.tag.toLowerCase(), c])),
    [allCounts],
  );

  const graph = useMemo(
    () =>
      buildExpertiseGraph(scopedData, canEdit, Number.POSITIVE_INFINITY, {
        maxEntities: Number.POSITIVE_INFINITY,
      }),
    [scopedData, canEdit],
  );

  // Build ordered skill clusters matching the 4 resume categories (+ Other for extra verified tags)
  const allClusters = useMemo<SkillCluster[]>(() => {
    const assigned = new Set<string>();
    const clusters: SkillCluster[] = [];

    for (const cat of resumeCategories) {
      const matched: SkillCount[] = [];
      for (const s of cat.skills) {
        const key = s.toLowerCase();
        const found = countByKey.get(key);
        if (found) {
          matched.push(found);
          assigned.add(key);
        }
      }
      if (matched.length > 0) {
        clusters.push({
          key: cat.label,
          label: cat.label,
          skills: matched,
          totalResumeInCategory: cat.skills.length,
        });
      }
    }

    const extras = allCounts.filter((c) => !assigned.has(c.tag.toLowerCase()));
    if (extras.length > 0) {
      clusters.push({
        key: 'Domain & Additional',
        label: 'Domain & Additional',
        skills: extras,
      });
    }

    return clusters;
  }, [resumeCategories, countByKey, allCounts]);

  const visibleClusters = useMemo(() => {
    if (activeCategory === 'All') return allClusters;
    return allClusters.filter((c) => c.key === activeCategory);
  }, [allClusters, activeCategory]);

  const totalResumeSkills = useMemo(
    () => resumeCategories.reduce((sum, c) => sum + c.skills.length, 0),
    [resumeCategories],
  );

  const connectedResumeCount = useMemo(
    () =>
      resumeCategories
        .flatMap((c) => c.skills)
        .filter((s) => countByKey.has(s.toLowerCase())).length,
    [resumeCategories, countByKey],
  );

  const unlinkedSkills = useMemo(() => {
    const source =
      activeCategory === 'All'
        ? resumeCategories.flatMap((c) => c.skills)
        : (resumeCategories.find((c) => c.label === activeCategory)?.skills ?? []);
    return source.filter((skill) => !countByKey.has(skill.toLowerCase()));
  }, [activeCategory, resumeCategories, countByKey]);

  // Clear focused entity if it disappears (e.g., when toggling Visitor Preview)
  const effectiveFocusedId = useMemo(
    () =>
      focusedEntityId && graph.entities.some((e) => e.id === focusedEntityId)
        ? focusedEntityId
        : null,
    [focusedEntityId, graph.entities],
  );

  const focusedEntity = useMemo(
    () => graph.entities.find((e) => e.id === effectiveFocusedId) ?? null,
    [graph.entities, effectiveFocusedId],
  );

  const activeEntityId = hoveredEntityId ?? effectiveFocusedId;
  const activeEntity = useMemo(
    () => graph.entities.find((e) => e.id === activeEntityId) ?? null,
    [graph.entities, activeEntityId],
  );

  const activeEntityTagKeys = useMemo(
    () => new Set((activeEntity?.tags ?? []).map((t) => t.toLowerCase())),
    [activeEntity],
  );

  const focusedEntityTagKeys = useMemo(
    () => new Set((focusedEntity?.tags ?? []).map((t) => t.toLowerCase())),
    [focusedEntity],
  );

  const selectedLower = useMemo(
    () => new Set(selectedTags.map((t) => t.toLowerCase())),
    [selectedTags],
  );

  const hasAnyFocus = Boolean(
    effectiveFocusedId || hoveredEntityId || hoveredSkill || selectedTags.length > 0,
  );

  const isMinimizing = Boolean(effectiveFocusedId && !showAllInFocus);

  const clustersForDisplay = useMemo(() => {
    if (!isMinimizing) return visibleClusters;
    return visibleClusters
      .map((cluster) => ({
        ...cluster,
        skills: cluster.skills.filter((s) => focusedEntityTagKeys.has(s.tag.toLowerCase())),
      }))
      .filter((cluster) => cluster.skills.length > 0);
  }, [isMinimizing, visibleClusters, focusedEntityTagKeys]);

  const minimizedSkillCount = useMemo(() => {
    if (!isMinimizing) return 0;
    const totalVisible = visibleClusters.reduce((sum, c) => sum + c.skills.length, 0);
    const shown = clustersForDisplay.reduce((sum, c) => sum + c.skills.length, 0);
    return Math.max(0, totalVisible - shown);
  }, [isMinimizing, visibleClusters, clustersForDisplay]);

  // Measure DOM anchors to draw exact Bezier connectors from Experience -> Skill Cluster
  const recomputeEdges = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const stageRect = stage.getBoundingClientRect();
    if (stageRect.width < 680) {
      setEdges([]);
      return;
    }

    const nextEdges: RenderedEdge[] = [];

    for (const ent of graph.entities) {
      // When an experience is locked in spotlight focus (and not hovering another),
      // only render its crisp outgoing branches to keep the diagram clean.
      if (effectiveFocusedId && !showAllInFocus && ent.id !== effectiveFocusedId && ent.id !== hoveredEntityId) {
        continue;
      }

      const expEl = expRefs.current.get(ent.id);
      if (!expEl) continue;
      const expRect = expEl.getBoundingClientRect();
      const x2 = expRect.left - stageRect.left;
      const y2 = expRect.top + expRect.height / 2 - stageRect.top;
      const entTagSet = new Set(ent.tags.map((t) => t.toLowerCase()));

      for (const cluster of clustersForDisplay) {
        const shared = cluster.skills.some((s) => entTagSet.has(s.tag.toLowerCase()));
        if (!shared) continue;

        const clEl = clusterRefs.current.get(cluster.key);
        if (!clEl) continue;
        const clRect = clEl.getBoundingClientRect();
        const x1 = clRect.right - stageRect.left;
        const y1 = clRect.top + clRect.height / 2 - stageRect.top;

        let active = false;
        if (hoveredSkill) {
          const hk = hoveredSkill.toLowerCase();
          active = entTagSet.has(hk) && cluster.skills.some((s) => s.tag.toLowerCase() === hk);
        } else if (activeEntityId) {
          active = ent.id === activeEntityId;
        } else if (selectedLower.size > 0) {
          active = cluster.skills.some(
            (s) => selectedLower.has(s.tag.toLowerCase()) && entTagSet.has(s.tag.toLowerCase()),
          );
        }

        nextEdges.push({
          id: `${ent.id}__${cluster.key}`,
          entityId: ent.id,
          clusterKey: cluster.key,
          x1,
          y1,
          x2,
          y2,
          active,
          dimmed: hasAnyFocus && !active,
        });
      }
    }

    // Paint active edges last so they sit cleanly on top of muted hairlines
    nextEdges.sort((a, b) => Number(a.active) - Number(b.active));
    setEdges(nextEdges);
  }, [
    graph.entities,
    clustersForDisplay,
    effectiveFocusedId,
    hoveredEntityId,
    hoveredSkill,
    activeEntityId,
    selectedLower,
    hasAnyFocus,
    showAllInFocus,
  ]);

  useLayoutEffect(() => {
    const raf = window.requestAnimationFrame(recomputeEdges);
    const timer = window.setTimeout(recomputeEdges, 240);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [recomputeEdges]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => recomputeEdges());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [recomputeEdges]);

  if (allCounts.length === 0 && totalResumeSkills === 0) {
    return null;
  }

  const getEntityBadge = (ent: GraphEntityNode): string => {
    if (ent.kind === 'study') {
      const exp = data.experiences.find((e) => e.id === ent.id);
      if (exp?.badgeLabel === 'Certs & Awards') return 'CERT';
      if (exp?.badgeLabel === 'Diploma') return 'DIPLOMA';
      if (exp?.badgeLabel === 'Degree') return 'DEGREE';
      return 'EDU';
    }
    return KIND_LABELS[ent.kind];
  };

  const handleToggleFocus = (entityId: string) => {
    setFocusedEntityId((prev) => {
      const next = prev === entityId ? null : entityId;
      if (next !== prev) setShowAllInFocus(false);
      return next;
    });
  };

  const clearFocus = () => {
    setFocusedEntityId(null);
    setHoveredEntityId(null);
    setHoveredSkill(null);
    setShowAllInFocus(false);
  };

  return (
    <section
      className={embedded ? undefined : 'bento-card'}
      aria-label="Visual Expertise Map"
    >
      <div className="section-header" style={{ marginBottom: 12, alignItems: 'center' }}>
        <div>
          <div className="section-kicker">
            Interactive Graph · {connectedResumeCount} / {totalResumeSkills} Resume Skills Linked
          </div>
          <h2>Skills Map</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {focusedEntity ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={clearFocus}
              title="Clear experience focus and show full map"
            >
              <X size={13} />
              <span>Clear Focus</span>
            </button>
          ) : (
            <p style={{ fontSize: '0.82rem' }}>
              Click an experience on the right to focus its skills · Click any skill to filter
            </p>
          )}
        </div>
      </div>

      {/* Category Filter Pills (matches resume Technical Skills sections) */}
      {resumeCategories.length > 0 && (
        <div
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}
          role="tablist"
          aria-label="Filter skills map by category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'All'}
            className={`tag-pill clickable ${activeCategory === 'All' ? 'selected' : ''}`}
            onClick={() => setActiveCategory('All')}
          >
            <span>All Connected</span>
            <span className="tag-count">{allCounts.length}</span>
          </button>
          {resumeCategories.map((cat) => {
            const linked = cat.skills.filter((s) => countByKey.has(s.toLowerCase())).length;
            return (
              <button
                key={cat.label}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat.label}
                className={`tag-pill clickable ${activeCategory === cat.label ? 'selected' : ''}`}
                onClick={() => setActiveCategory(cat.label)}
              >
                <span>{cat.label}</span>
                <span className="tag-count">
                  {linked}/{cat.skills.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Left-to-Right Spotlight Stage: Experiences -> Bezier Wires -> Skill Clusters */}
      <div ref={stageRef} className="emap-stage">
        <svg className="emap-svg" aria-hidden="true">
          {edges.map((edge) => {
            const midX = (edge.x1 + edge.x2) / 2;
            const d = `M ${edge.x1} ${edge.y1} C ${midX} ${edge.y1}, ${midX} ${edge.y2}, ${edge.x2} ${edge.y2}`;
            return (
              <g key={edge.id}>
                <path
                  d={d}
                  className="emap-edge"
                  stroke={edge.active ? 'var(--accent)' : 'var(--text-muted)'}
                  strokeWidth={edge.active ? 2 : 1}
                  strokeOpacity={edge.active ? 0.9 : edge.dimmed ? 0.06 : 0.22}
                />
                {edge.active && (
                  <>
                    <circle cx={edge.x1} cy={edge.y1} r={3.2} fill="var(--accent)" />
                    <circle cx={edge.x2} cy={edge.y2} r={3.2} fill="var(--accent)" />
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* Left Column: Branching Skill Clusters */}
        <div className="emap-left" aria-label="Connected skills grouped by category">
          <span className="emap-col-label">
            {focusedEntity && !showAllInFocus
              ? `Skills Used in Selected Entry (${focusedEntity.tags.length})`
              : `Skills by Category`}
          </span>

          {clustersForDisplay.length > 0 ? (
            clustersForDisplay.map((cluster) => {
              const clusterMatchesActive = activeEntity
                ? cluster.skills.some((s) => activeEntityTagKeys.has(s.tag.toLowerCase()))
                : hoveredSkill
                  ? cluster.skills.some((s) => s.tag.toLowerCase() === hoveredSkill.toLowerCase())
                  : selectedLower.size > 0
                    ? cluster.skills.some((s) => selectedLower.has(s.tag.toLowerCase()))
                    : false;

              const clusterDimmed = hasAnyFocus && !clusterMatchesActive;

              return (
                <div
                  key={cluster.key}
                  ref={(el) => {
                    if (el) clusterRefs.current.set(cluster.key, el);
                    else clusterRefs.current.delete(cluster.key);
                  }}
                  className={`emap-group-card ${
                    clusterMatchesActive && hasAnyFocus ? 'is-highlighted' : ''
                  } ${clusterDimmed ? 'is-dimmed' : ''}`}
                >
                  <div className="emap-group-head">
                    <span className="emap-group-title">{cluster.label}</span>
                    <span className="emap-group-count">
                      {cluster.skills.length}
                      {cluster.totalResumeInCategory && !isMinimizing
                        ? ` / ${cluster.totalResumeInCategory}`
                        : ''}
                    </span>
                  </div>
                  <div className="emap-skill-pills">
                    {cluster.skills.map((sc) => {
                      const key = sc.tag.toLowerCase();
                      const isSelected = selectedLower.has(key);
                      const isHovered = hoveredSkill?.toLowerCase() === key;
                      const matchesEntity = activeEntity ? activeEntityTagKeys.has(key) : false;
                      const isSpotlit = isSelected || isHovered || (Boolean(activeEntity) && matchesEntity);
                      const isSkillDimmed = Boolean(
                        (activeEntity && !matchesEntity && !isHovered) ||
                          (hoveredSkill && !isHovered) ||
                          (!activeEntity && !hoveredSkill && selectedLower.size > 0 && !isSelected),
                      );

                      return (
                        <button
                          key={sc.tag}
                          type="button"
                          aria-pressed={isSelected}
                          className={`tag-pill clickable emap-skill-pill ${
                            isSelected ? 'selected' : isSpotlit ? 'is-spotlit' : ''
                          } ${isSkillDimmed ? 'is-dimmed' : ''}`}
                          onMouseEnter={() => setHoveredSkill(sc.tag)}
                          onMouseLeave={() => setHoveredSkill(null)}
                          onClick={() => toggleTag(sc.tag)}
                          title={`${sc.tag} — ${sc.total} linked entry(s). Click to filter.`}
                        >
                          <span>{sc.tag}</span>
                          {!isMinimizing && <span className="tag-count">{sc.total}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty-state" style={{ padding: '24px 16px' }}>
              No linked skills in this category for the selected entry.
            </div>
          )}

          {effectiveFocusedId && minimizedSkillCount > 0 && (
            <div className="emap-minimized-bar">
              <span>
                {minimizedSkillCount} other connected{' '}
                {minimizedSkillCount === 1 ? 'skill' : 'skills'} minimized to save space.
              </span>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                style={{ padding: '2px 8px', fontSize: '0.74rem' }}
                onClick={() => setShowAllInFocus(true)}
              >
                Show all (blurred)
              </button>
            </div>
          )}

          {effectiveFocusedId && showAllInFocus && (
            <div className="emap-minimized-bar">
              <span>Showing all connected skills (unrelated skills blurred).</span>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                style={{ padding: '2px 8px', fontSize: '0.74rem' }}
                onClick={() => setShowAllInFocus(false)}
              >
                Minimize unrelated
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Experiences & Credentials */}
        <div className="emap-right" aria-label="Experiences and credentials">
          <span className="emap-col-label">
            Experience ({graph.entities.length})
          </span>
          {graph.entities.map((ent) => {
            const isFocused = ent.id === effectiveFocusedId;
            const isCompact = Boolean(effectiveFocusedId && !isFocused);
            const entTagSet = new Set(ent.tags.map((t) => t.toLowerCase()));
            const matchesHoveredSkill = Boolean(
              hoveredSkill && entTagSet.has(hoveredSkill.toLowerCase()),
            );
            const matchesSelectedTags =
              selectedLower.size > 0 &&
              ent.tags.some((t) => selectedLower.has(t.toLowerCase()));
            const isRelated = matchesHoveredSkill || matchesSelectedTags || ent.id === hoveredEntityId;
            const isDimmed = Boolean(
              (effectiveFocusedId && !isFocused && ent.id !== hoveredEntityId) ||
                (hoveredSkill && !matchesHoveredSkill) ||
                (!effectiveFocusedId && !hoveredSkill && !hoveredEntityId && selectedLower.size > 0 && !matchesSelectedTags),
            );

            return (
              <div
                key={ent.id}
                ref={(el) => {
                  if (el) expRefs.current.set(ent.id, el);
                  else expRefs.current.delete(ent.id);
                }}
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={isFocused}
                  className={`emap-exp-card ${isFocused ? 'is-focused' : isRelated ? 'is-related' : ''} ${
                    isDimmed ? 'is-dimmed' : ''
                  } ${isCompact ? 'is-compact' : ''}`}
                  onClick={() => handleToggleFocus(ent.id)}
                  onMouseEnter={() => setHoveredEntityId(ent.id)}
                  onMouseLeave={() => setHoveredEntityId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleToggleFocus(ent.id);
                    }
                  }}
                >
                  <div className="emap-exp-top">
                    <span
                      className={`emap-exp-badge ${ent.kind === 'study' ? 'is-secondary' : ''}`}
                    >
                      {getEntityBadge(ent)}
                    </span>
                    <span className="emap-exp-count">
                      {ent.tags.length} {ent.tags.length === 1 ? 'skill' : 'skills'}
                    </span>
                  </div>
                  <div className="emap-exp-title">{ent.label}</div>
                  {ent.sublabel && <div className="emap-exp-sub">{ent.sublabel}</div>}
                  {isFocused && (
                    <button
                      type="button"
                      className="emap-exp-jump"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEntity(ent);
                      }}
                    >
                      <span>
                        {ent.kind === 'work' || ent.kind === 'study'
                          ? 'View in Career Journey'
                          : 'Open details'}
                      </span>
                      <ArrowRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Exhaustive resume-listed skills without an explicit edge on currently visible entries */}
      {unlinkedSkills.length > 0 && !isMinimizing && (
        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            opacity: hasAnyFocus ? 0.45 : 1,
            transition: 'opacity 200ms ease',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              Additional resume skills ({unlinkedSkills.length}):
            </strong>{' '}
            {canEdit
              ? 'Listed on your resume without a published linked entry yet (enable Notes/Repos or tag an entry to draw connections).'
              : 'Listed under Technical Skills on resume.'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {unlinkedSkills.map((skill) => (
              <span
                key={skill}
                className="tag-pill"
                style={{ opacity: 0.78, borderStyle: 'dashed' }}
                title={`${skill} — listed on resume`}
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
