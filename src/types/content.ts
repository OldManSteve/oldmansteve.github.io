export type WorldMode = 'portfolio' | 'life';
export type ThemeMode = 'dark' | 'light';
export type TagMatchMode = 'any' | 'all';
export type PortfolioSubTab = 'overview' | 'experience' | 'projects' | 'blog';

export type ContentBlock =
  | { id: string; type: 'heading'; level: 2 | 3; text: string }
  | { id: string; type: 'text'; content: string }
  | { id: string; type: 'image'; src: string; caption?: string }
  | { id: string; type: 'code'; language: string; code: string }
  | {
      id: string;
      type: 'checklist';
      title: string;
      items: { id: string; text: string; checked: boolean }[];
    }
  | {
      id: string;
      type: 'rating';
      score: number;
      maxScore: number;
      label: string;
      status: string;
    }
  | {
      id: string;
      type: 'specs';
      items: { id: string; label: string; value: string }[];
    }
  | {
      id: string;
      type: 'callout';
      tone: 'info' | 'tip' | 'highlight';
      title: string;
      text: string;
    };

export interface SiteConfig {
  id: 'main';
  displayName: string;
  brandHandle: string;
  headline: string;
  subheadline: string;
  bio: string;
  location: string;
  githubUsername: string;
  linkedinUrl: string;
  email: string;
  resumePdfUrl: string;
  beyondWorkEnabled: boolean;
  beyondWorkIntro: string;
  showExpertiseMap?: boolean;
  showSkillLens?: boolean;
  showFeaturedProjects?: boolean;
  showFeaturedPosts?: boolean;
  showResumeButton?: boolean;
  showLinkedinButton?: boolean;
  defaultTheme: ThemeMode;
  skillGroups?: { label: string; items: string }[];
}

export interface TabItem {
  id: string;
  world: 'life';
  slug: string;
  label: string;
  description: string;
  icon:
    | 'utensils'
    | 'gamepad'
    | 'sparkles'
    | 'book'
    | 'camera'
    | 'compass'
    | 'coffee'
    | 'music'
    | 'wrench';
  enabled: boolean;
  order: number;
}

export interface ExperienceItem {
  id: string;
  kind: 'work' | 'study';
  badgeLabel?: string;
  title: string;
  organization: string;
  period: string;
  location: string;
  summary: string;
  highlights: string[];
  tags: string[];
  published: boolean;
  order: number;
}

export interface RepoItem {
  id: string;
  name: string;
  fullName: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string;
  stars: number;
  forks: number;
  githubTopics: string[];
  customTags: string[];
  coverImage: string;
  blocks: ContentBlock[];
  pinned: boolean;
  published: boolean;
  order?: number;
  updatedAt: string;
}

export interface PostItem {
  id: string;
  world: WorldMode;
  tabSlug: string;
  category: string;
  title: string;
  subtitle: string;
  coverImage: string;
  tags: string[];
  blocks: ContentBlock[];
  featured: boolean;
  published: boolean;
  order?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioData {
  siteConfig: SiteConfig;
  tabs: TabItem[];
  experiences: ExperienceItem[];
  repos: RepoItem[];
  posts: PostItem[];
}

export interface SkillCount {
  tag: string;
  total: number;
  work: number;
  study: number;
  repos: number;
  posts: number;
}

export interface GraphSkillNode {
  tag: string;
  count: number;
  x: number;
  y: number;
}

export interface GraphEntityNode {
  id: string;
  kind: 'work' | 'study' | 'repo' | 'post';
  label: string;
  sublabel: string;
  tags: string[];
  x: number;
  y: number;
}

export interface GraphEdge {
  id: string;
  skillTag: string;
  entityId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ExpertiseGraphData {
  skills: GraphSkillNode[];
  entities: GraphEntityNode[];
  edges: GraphEdge[];
  height: number;
}
