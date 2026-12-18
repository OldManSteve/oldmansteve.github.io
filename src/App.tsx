import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { BeyondWorkView } from './components/BeyondWorkView';
import { BlockBuilderModal } from './components/BlockBuilderModal';
import { Navbar } from './components/Navbar';
import {
  ExperienceEditorModal,
  RepoEnrichModal,
  SiteSettingsModal,
  TabManagerModal,
} from './components/OwnerModals';
import { PortfolioView } from './components/PortfolioView';
import { PostReaderModal, type ReaderTarget } from './components/PostReaderModal';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import type { ExperienceItem, PostItem, RepoItem, WorldMode } from './types/content';

const CURRENT_YEAR = new Date().getFullYear();

function PortfolioShell() {
  const {
    data,
    loading,
    isStudioMode,
    canEdit,
    world,
    lifeTab,
    toastMessage,
    toggleTag,
    setWorld,
  } = usePortfolio();

  const [readerTarget, setReaderTarget] = useState<ReaderTarget | null>(null);
  const [builderState, setBuilderState] = useState<{
    open: boolean;
    post: PostItem | null;
    defaults: { world: WorldMode; tabSlug: string };
  }>({
    open: false,
    post: null,
    defaults: { world: 'portfolio', tabSlug: 'blog' },
  });
  const [experienceModal, setExperienceModal] = useState<{
    open: boolean;
    item: ExperienceItem | null;
    defaultKind: 'work' | 'study';
  }>({ open: false, item: null, defaultKind: 'work' });
  const [editingRepo, setEditingRepo] = useState<RepoItem | null>(null);
  const [tabManagerOpen, setTabManagerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const openPostBuilder = (
    post: PostItem | null,
    defaults?: { world: WorldMode; tabSlug: string },
  ) => {
    setBuilderState({
      open: true,
      post,
      defaults: defaults || {
        world,
        tabSlug: world === 'life' ? lifeTab : 'blog',
      },
    });
  };

  return (
    <div className="app-shell">
      <Navbar onOpenTabManager={() => setTabManagerOpen(true)} />

      <main className="main-content">
        <div className="container">
          {loading ? (
            <div className="empty-state">Loading portfolio…</div>
          ) : world === 'portfolio' ? (
            <PortfolioView
              onOpenReader={setReaderTarget}
              onEditPost={(p, def) => openPostBuilder(p, def)}
              onEditExperience={(item, defaultKind = 'work') =>
                setExperienceModal({ open: true, item, defaultKind })
              }
              onEditRepo={(repo) => setEditingRepo(repo)}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          ) : (
            <BeyondWorkView
              onOpenReader={setReaderTarget}
              onEditPost={(p, def) => openPostBuilder(p, def)}
              onOpenTabManager={() => setTabManagerOpen(true)}
            />
          )}
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            © {CURRENT_YEAR} {data.siteConfig.displayName} · Hosted on GitHub Pages
          </span>
          <span className="mono" style={{ fontSize: '0.74rem' }}>
            {isStudioMode
              ? 'Local Studio · Toggle Visitor Preview: Ctrl/Cmd + Shift + E'
              : 'Built with React & TypeScript · Hosted on GitHub Pages'}
          </span>
        </div>
      </footer>

      <PostReaderModal
        target={readerTarget}
        canEdit={canEdit}
        onClose={() => setReaderTarget(null)}
        onSelectTag={(tag) => {
          setWorld('portfolio');
          toggleTag(tag);
        }}
        onEditPost={(post) => openPostBuilder(post)}
        onEditRepo={(repo) => setEditingRepo(repo)}
      />

      {builderState.open && (
        <BlockBuilderModal
          initialPost={builderState.post}
          defaults={builderState.defaults}
          onClose={() => setBuilderState((s) => ({ ...s, open: false }))}
        />
      )}

      {experienceModal.open && (
        <ExperienceEditorModal
          initial={experienceModal.item}
          defaultKind={experienceModal.defaultKind}
          onClose={() =>
            setExperienceModal({ open: false, item: null, defaultKind: 'work' })
          }
        />
      )}

      {editingRepo && (
        <RepoEnrichModal repo={editingRepo} onClose={() => setEditingRepo(null)} />
      )}

      {tabManagerOpen && <TabManagerModal onClose={() => setTabManagerOpen(false)} />}

      {settingsOpen && <SiteSettingsModal onClose={() => setSettingsOpen(false)} />}

      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} style={{ color: 'var(--accent-secondary)' }} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PortfolioProvider>
      <PortfolioShell />
    </PortfolioProvider>
  );
}
