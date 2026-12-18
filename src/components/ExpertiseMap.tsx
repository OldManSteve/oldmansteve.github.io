import { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { buildExpertiseGraph } from '../utils/skillGraph';
import type { GraphEntityNode } from '../types/content';

interface ExpertiseMapProps {
  onSelectEntity: (entity: GraphEntityNode) => void;
  embedded?: boolean;
}

const KIND_LABELS: Record<GraphEntityNode['kind'], string> = {
  work: 'WORK',
  study: 'DEGREE',
  repo: 'REPO',
  post: 'POST',
};

export function ExpertiseMap({ onSelectEntity, embedded = false }: ExpertiseMapProps) {
  const { data, canEdit, selectedTags, toggleTag } = usePortfolio();
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [hoveredEntityId, setHoveredEntityId] = useState<string | null>(null);

  const graph = useMemo(
    () =>
      buildExpertiseGraph(
        {
          experiences: data.experiences,
          repos: canEdit || data.siteConfig.showFeaturedProjects !== false ? data.repos : [],
          posts: canEdit || data.siteConfig.showFeaturedPosts !== false ? data.posts : [],
        },
        canEdit,
        embedded ? 6 : 7,
      ),
    [
      data.experiences,
      data.repos,
      data.posts,
      data.siteConfig.showFeaturedProjects,
      data.siteConfig.showFeaturedPosts,
      canEdit,
      embedded,
    ],
  );

  // Compute responsive geometry for compact embedded card vs standalone full width
  const layout = useMemo(() => {
    if (!embedded) {
      return {
        viewWidth: 820,
        height: graph.height,
        skills: graph.skills,
        entities: graph.entities,
        edges: graph.edges,
        skillRectX: 18,
        skillRectW: 170,
        skillRectH: 32,
        skillTextX: 34,
        skillCountX: 174,
        skillMaxChars: 16,
        entityRectX: 456,
        entityRectW: 346,
        entityRectH: 34,
        entityKindX: 470,
        entityLabelX: 526,
        entityMaxChars: 34,
      };
    }

    const entities = graph.entities.slice(0, 7);
    const entityIds = new Set(entities.map((e) => e.id));
    const skills = graph.skills.slice(0, 6);
    const rows = Math.max(skills.length, entities.length, 4);
    const height = Math.max(228, rows * 38 + 20);

    const skillGap = skills.length > 1 ? (height - 44) / (skills.length - 1) : 0;
    const mappedSkills = skills.map((s, idx) => ({
      ...s,
      x: 75,
      y: skills.length === 1 ? height / 2 : 22 + idx * skillGap,
    }));

    const entityGap = entities.length > 1 ? (height - 44) / (entities.length - 1) : 0;
    const mappedEntities = entities.map((e, idx) => ({
      ...e,
      x: 224,
      y: entities.length === 1 ? height / 2 : 22 + idx * entityGap,
    }));

    const skillByTag = new Map(mappedSkills.map((s) => [s.tag.toLowerCase(), s]));
    const entityById = new Map(mappedEntities.map((e) => [e.id, e]));

    const mappedEdges = graph.edges
      .filter((edge) => entityIds.has(edge.entityId) && skillByTag.has(edge.skillTag.toLowerCase()))
      .map((edge) => {
        const s = skillByTag.get(edge.skillTag.toLowerCase())!;
        const e = entityById.get(edge.entityId)!;
        return {
          ...edge,
          x1: 146,
          y1: s.y,
          x2: 222,
          y2: e.y,
        };
      });

    return {
      viewWidth: 520,
      height,
      skills: mappedSkills,
      entities: mappedEntities,
      edges: mappedEdges,
      skillRectX: 4,
      skillRectW: 142,
      skillRectH: 28,
      skillTextX: 16,
      skillCountX: 134,
      skillMaxChars: 13,
      entityRectX: 222,
      entityRectW: 294,
      entityRectH: 30,
      entityKindX: 232,
      entityLabelX: 282,
      entityMaxChars: 31,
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

  if (layout.skills.length === 0 || layout.entities.length === 0) {
    return null;
  }

  const svgContent = (
    <div className="expertise-map-wrap">
      <svg
        className={`expertise-svg ${embedded ? 'compact' : ''}`}
        viewBox={`0 0 ${layout.viewWidth} ${layout.height}`}
        role="img"
        aria-label="Connections between expertise skills and work, degree, GitHub repos, and posts"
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
              strokeWidth={active ? 2 : 1.1}
              strokeOpacity={active ? 0.92 : hasFocus ? 0.1 : 0.28}
            />
          );
        })}

        {/* Left Column: Expertise Skill Nodes */}
        {layout.skills.map((s) => {
          const active = isSkillHighlighted(s.tag);
          const selected = selectedLower.has(s.tag.toLowerCase());
          const halfH = layout.skillRectH / 2;
          return (
            <g
              key={s.tag}
              className="map-node"
              opacity={active ? 1 : 0.34}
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
              <rect
                x={layout.skillRectX}
                y={s.y - halfH}
                width={layout.skillRectW}
                height={layout.skillRectH}
                rx={halfH}
                fill={selected ? 'var(--accent)' : 'var(--bg-surface-elevated)'}
                stroke={selected || active ? 'var(--accent)' : 'var(--border-strong)'}
                strokeWidth={selected ? 1.5 : 1}
              />
              <text
                x={layout.skillTextX}
                y={s.y + 4}
                fill={selected ? 'var(--accent-contrast)' : 'var(--text-primary)'}
                fontSize={embedded ? 11.5 : 12.5}
                fontWeight={600}
                fontFamily="var(--font-mono)"
              >
                {s.tag.length > layout.skillMaxChars
                  ? `${s.tag.slice(0, layout.skillMaxChars - 1)}…`
                  : s.tag}
              </text>
              <text
                x={layout.skillCountX}
                y={s.y + 4}
                textAnchor="end"
                fill={selected ? 'var(--accent-contrast)' : 'var(--text-muted)'}
                fontSize={10.5}
                fontFamily="var(--font-mono)"
              >
                {s.count}
              </text>
            </g>
          );
        })}

        {/* Right Column: Proof Point Nodes (Work / Degree / Repo / Post) */}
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
              opacity={active ? 1 : 0.32}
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
                {ent.kind === 'study' &&
                data.experiences.find((e) => e.id === ent.id)?.badgeLabel === 'Certs & Awards'
                  ? 'CERT'
                  : ent.kind === 'study'
                    ? 'EDU'
                    : KIND_LABELS[ent.kind]}
              </text>
              <text
                x={layout.entityLabelX}
                y={ent.y + 4}
                fill="var(--text-primary)"
                fontSize={embedded ? 11.5 : 12.5}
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
  );

  if (embedded) {
    return svgContent;
  }

  return (
    <section className="bento-card" aria-label="Visual Expertise Map">
      <div className="section-header" style={{ marginBottom: 14 }}>
        <div>
          <div className="section-kicker">Interactive Graph</div>
          <h2>Visual Expertise Map</h2>
        </div>
        <p style={{ fontSize: '0.84rem' }}>
          Hover to trace connections · Click any skill to toggle the Skill Lens · Click a proof
          point to open it
        </p>
      </div>
      {svgContent}
    </section>
  );
}
