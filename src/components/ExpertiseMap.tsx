import { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type { GraphEntityNode } from '../types/content';
import {
  buildExpertiseGraph,
  computeSkillCounts,
  parseResumeSkillGroups,
} from '../utils/skillGraph';

interface ExpertiseMapProps {
  onSelectEntity: (entity: GraphEntityNode) => void;
  embedded?: boolean;
}

const KIND_LABELS: Record<GraphEntityNode['kind'], string> = {
  work: 'WORK',
  study: 'EDU',
  repo: 'REPO',
  post: 'POST',
};

export function ExpertiseMap({ onSelectEntity, embedded = false }: ExpertiseMapProps) {
  const { data, canEdit, selectedTags, toggleTag } = usePortfolio();
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');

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

  const connectedKeySet = useMemo(
    () => new Set(allCounts.map((c) => c.tag.toLowerCase())),
    [allCounts],
  );

  const allowedSkillTags = useMemo(() => {
    if (activeCategory === 'All') return undefined;
    const match = resumeCategories.find((c) => c.label === activeCategory);
    return match ? match.skills : undefined;
  }, [activeCategory, resumeCategories]);

  const unlinkedSkills = useMemo(() => {
    const source =
      activeCategory === 'All'
        ? resumeCategories.flatMap((c) => c.skills)
        : (resumeCategories.find((c) => c.label === activeCategory)?.skills ?? []);
    return source.filter((skill) => !connectedKeySet.has(skill.toLowerCase()));
  }, [activeCategory, resumeCategories, connectedKeySet]);

  const totalResumeSkills = useMemo(
    () => resumeCategories.reduce((sum, c) => sum + c.skills.length, 0),
    [resumeCategories],
  );

  const connectedResumeCount = useMemo(
    () =>
      resumeCategories
        .flatMap((c) => c.skills)
        .filter((s) => connectedKeySet.has(s.toLowerCase())).length,
    [resumeCategories, connectedKeySet],
  );

  const graph = useMemo(
    () =>
      buildExpertiseGraph(scopedData, canEdit, embedded ? 8 : Number.POSITIVE_INFINITY, {
        allowedSkillTags,
        maxEntities: Number.POSITIVE_INFINITY,
        compact: embedded,
      }),
    [scopedData, canEdit, embedded, allowedSkillTags],
  );

  const layout = useMemo(() => {
    const isDense = graph.skills.length > 12;
    const skillRectH = embedded ? 26 : isDense ? 25 : 30;
    const viewWidth = embedded ? 560 : 880;
    const skillRectX = embedded ? 4 : 14;
    const skillRectW = embedded ? 176 : 214;
    const skillTextX = skillRectX + 12;
    const skillCountX = skillRectX + skillRectW - 12;
    const entityRectX = embedded ? 248 : 488;
    const entityRectW = embedded ? 308 : 378;
    const entityRectH = embedded ? 30 : 34;
    const entityKindX = entityRectX + 12;
    const entityLabelX = entityRectX + 60;

    const entityRows = Math.max(graph.entities.length, 1);
    const entityStep = entityRectH + 12;
    const entityBlockH = entityRows * entityStep - 12;
    const totalHeight = Math.max(graph.height, entityBlockH + 48);
    const entityStartY = (totalHeight - entityBlockH) / 2 + entityRectH / 2;

    const entities = graph.entities.map((e, idx) => ({
      ...e,
      x: entityRectX,
      y: entityRows === 1 ? totalHeight / 2 : entityStartY + idx * entityStep,
    }));

    const skillGap =
      graph.skills.length > 1 ? (totalHeight - 52) / (graph.skills.length - 1) : 0;
    const skills = graph.skills.map((s, idx) => ({
      ...s,
      x: skillRectX + skillRectW / 2,
      y: graph.skills.length === 1 ? totalHeight / 2 : 26 + idx * skillGap,
    }));

    const skillByKey = new Map(skills.map((s) => [s.tag.toLowerCase(), s]));
    const entityById = new Map(entities.map((e) => [e.id, e]));

    const edges = graph.edges
      .map((edge) => {
        const s = skillByKey.get(edge.skillTag.toLowerCase());
        const e = entityById.get(edge.entityId);
        if (!s || !e) return null;
        return {
          ...edge,
          x1: skillRectX + skillRectW,
          y1: s.y,
          x2: entityRectX,
          y2: e.y,
        };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);

    return {
      viewWidth,
      height: totalHeight,
      skills,
      entities,
      edges,
      skillRectX,
      skillRectW,
      skillRectH,
      skillTextX,
      skillCountX,
      skillFontSize: embedded ? 10.5 : isDense ? 11 : 12,
      skillMaxChars: embedded ? 19 : 23,
      entityRectX,
      entityRectW,
      entityRectH,
      entityKindX,
      entityLabelX,
      entityMaxChars: embedded ? 34 : 38,
    };
  }, [graph, embedded]);

  const selectedLower = useMemo(
    () => new Set(selectedTags.map((t) => t.toLowerCase())),
    [selectedTags],
  );

  const hasFocus = Boolean(hoveredSkill || hoveredEntityId || selectedTags.length > 0);

  const isEdgeHighlighted = (skillTag: string, entityId: string): boolean => {
    if (hoveredSkill) return skillTag.toLowerCase() === hoveredSkill.toLowerCase();
    if (hoveredEntityId) return entityId === hoveredEntityId;
    if (selectedLower.size > 0) return selectedLower.has(skillTag.toLowerCase());
    return false;
  };

  const isSkillHighlighted = (tag: string): boolean => {
    if (!hasFocus) return true;
    if (hoveredSkill) return tag.toLowerCase() === hoveredSkill.toLowerCase();
    if (hoveredEntityId) {
      return graph.edges.some(
        (e) => e.entityId === hoveredEntityId && e.skillTag.toLowerCase() === tag.toLowerCase(),
      );
    }
    return selectedLower.has(tag.toLowerCase());
  };

  const isEntityHighlighted = (entity: GraphEntityNode): boolean => {
    if (!hasFocus) return true;
    if (hoveredEntityId) return entity.id === hoveredEntityId;
    if (hoveredSkill) {
      return entity.tags.some((t) => t.toLowerCase() === hoveredSkill.toLowerCase());
    }
    return entity.tags.some((t) => selectedLower.has(t.toLowerCase()));
  };

  if (allCounts.length === 0 && totalResumeSkills === 0) {
    return null;
  }

  const getEntityBadge = (ent: GraphEntityNode): string => {
    if (ent.kind === 'study') {
      const exp = data.experiences.find((e) => e.id === ent.id);
      return exp?.badgeLabel === 'Certs & Awards' ? 'CERT' : 'EDU';
    }
    return KIND_LABELS[ent.kind];
  };

  const svgContent =
    layout.skills.length > 0 && layout.entities.length > 0 ? (
      <div className="expertise-map-wrap">
        <svg
          className={`expertise-svg ${embedded ? 'compact' : ''}`}
          viewBox={`0 0 ${layout.viewWidth} ${layout.height}`}
          role="img"
          aria-label="Connections between verified resume skills and work, education, certifications, repos, and projects"
        >
          {/* Cubic Bezier Connections */}
          {layout.edges.map((edge) => {
            const active = isEdgeHighlighted(edge.skillTag, edge.entityId);
            const midX = (edge.x1 + edge.x2) / 2;
            const d = `M ${edge.x1} ${edge.y1} C ${midX} ${edge.y1}, ${midX} ${edge.y2}, ${edge.x2} ${edge.y2}`;
            return (
              <path
                key={edge.id}
                d={d}
                className="map-edge"
                stroke={active ? 'var(--accent)' : 'var(--text-muted)'}
                strokeWidth={active ? 2 : 1}
                strokeOpacity={active ? 0.92 : hasFocus ? 0.08 : 0.24}
              />
            );
          })}

          {/* Left Column: Connected Expertise Skill Nodes */}
          {layout.skills.map((s) => {
            const active = isSkillHighlighted(s.tag);
            const selected = selectedLower.has(s.tag.toLowerCase());
            const halfH = layout.skillRectH / 2;
            return (
              <g
                key={s.tag}
                className="map-node"
                opacity={active ? 1 : 0.28}
                onMouseEnter={() => setHoveredSkill(s.tag)}
                onMouseLeave={() => setHoveredSkill(null)}
                onClick={() => toggleTag(s.tag)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleTag(s.tag);
                  }
                }}
              >
                <title>{`${s.tag} — ${s.count} linked proof point(s). Click to filter.`}</title>
                <rect
                  x={layout.skillRectX}
                  y={s.y - halfH}
                  width={layout.skillRectW}
                  height={layout.skillRectH}
                  rx={halfH}
                  fill={selected ? 'var(--accent)' : 'var(--bg-surface-elevated)'}
                  stroke={selected || active ? 'var(--accent)' : 'var(--border-strong)'}
                  strokeWidth={selected ? 1.5 : 0.9}
                />
                <text
                  x={layout.skillTextX}
                  y={s.y + 3.5}
                  fill={selected ? 'var(--accent-contrast)' : 'var(--text-primary)'}
                  fontSize={layout.skillFontSize}
                  fontWeight={600}
                  fontFamily="var(--font-mono)"
                >
                  {s.tag.length > layout.skillMaxChars
                    ? `${s.tag.slice(0, layout.skillMaxChars - 1)}…`
                    : s.tag}
                </text>
                <text
                  x={layout.skillCountX}
                  y={s.y + 3.5}
                  textAnchor="end"
                  fill={selected ? 'var(--accent-contrast)' : 'var(--text-muted)'}
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                >
                  {s.count}
                </text>
              </g>
            );
          })}

          {/* Right Column: Proof Point Nodes (Work / Education / Certs / Repos / Projects) */}
          {layout.entities.map((ent) => {
            const active = isEntityHighlighted(ent);
            const halfH = layout.entityRectH / 2;
            const badgeColor =
              ent.kind === 'work' || ent.kind === 'repo'
                ? 'var(--accent-text)'
                : 'var(--accent-secondary-text)';
            return (
              <g
                key={ent.id}
                className="map-node"
                opacity={active ? 1 : 0.28}
                onMouseEnter={() => setHoveredEntityId(ent.id)}
                onMouseLeave={() => setHoveredEntityId(null)}
                onClick={() => onSelectEntity(ent)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectEntity(ent);
                  }
                }}
              >
                <title>{`${ent.label} (${ent.sublabel}) — Click to jump to entry`}</title>
                <rect
                  x={layout.entityRectX}
                  y={ent.y - halfH}
                  width={layout.entityRectW}
                  height={layout.entityRectH}
                  rx={8}
                  fill="var(--bg-surface-elevated)"
                  stroke={active && hasFocus ? 'var(--accent)' : 'var(--border-hairline)'}
                  strokeWidth={active && hasFocus ? 1.4 : 1}
                />
                <text
                  x={layout.entityKindX}
                  y={ent.y + 3.5}
                  fill={badgeColor}
                  fontSize={9.5}
                  fontWeight={700}
                  fontFamily="var(--font-mono)"
                >
                  {getEntityBadge(ent)}
                </text>
                <text
                  x={layout.entityLabelX}
                  y={ent.y + 4}
                  fill="var(--text-primary)"
                  fontSize={embedded ? 11.5 : 12.2}
                  fontWeight={600}
                  fontFamily="var(--font-sans)"
                >
                  {ent.label.length > layout.entityMaxChars
                    ? `${ent.label.slice(0, layout.entityMaxChars - 1)}…`
                    : ent.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    ) : (
      <div className="empty-state" style={{ padding: '24px 16px' }}>
        No published entries explicitly cite skills in this category yet.
      </div>
    );

  if (embedded) {
    return svgContent;
  }

  return (
    <section className="bento-card" aria-label="Visual Expertise Map">
      <div className="section-header" style={{ marginBottom: 12 }}>
        <div>
          <div className="section-kicker">
            Interactive Graph · {connectedResumeCount} / {totalResumeSkills} Resume Skills Linked
          </div>
          <h2>Visual Expertise Map</h2>
        </div>
        <p style={{ fontSize: '0.82rem' }}>
          Hover to trace verified resume links · Click a skill to filter · Click an entry to jump
        </p>
      </div>

      {/* Category Filter Pills (matches resume Technical Skills sections) */}
      {resumeCategories.length > 0 && (
        <div
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}
          role="tablist"
          aria-label="Filter expertise map by skill category"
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
            const linked = cat.skills.filter((s) => connectedKeySet.has(s.toLowerCase())).length;
            const isActive = activeCategory === cat.label;
            return (
              <button
                key={cat.label}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`tag-pill clickable ${isActive ? 'selected' : ''}`}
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

      {svgContent}

      {/* Exhaustive resume-listed skills without an explicit edge on currently visible entries */}
      {unlinkedSkills.length > 0 && (
        <div
          style={{
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid var(--border-hairline)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              Additional resume skills ({unlinkedSkills.length}):
            </strong>{' '}
            {canEdit
              ? 'Listed on your resume without a published linked card yet (enable Notes/Repos or tag an entry to draw connections).'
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
