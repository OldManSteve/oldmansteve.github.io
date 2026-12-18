import type { IdentityConfig, PortfolioViewItem } from '../types/navigation';

export const DEFAULT_IDENTITY: IdentityConfig = {
  name: 'Benjamin Liew',
  handle: 'oldmansteve.github.io',
  location: 'Singapore',
};

export const PORTFOLIO_VIEWS: PortfolioViewItem[] = [
  { id: 'gallery', label: 'Gallery', shortLabel: 'Gallery' },
  { id: 'career-journal', label: 'Career Journal', shortLabel: 'Journal' },
  { id: 'repos', label: 'Repos', shortLabel: 'Repos' },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes' },
];
