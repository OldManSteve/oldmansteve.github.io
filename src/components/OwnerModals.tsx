import { Eye, EyeOff, GripVertical, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { uploadStudioImage } from '../services/studio';
import type { ExperienceItem, RepoItem, SiteConfig, TabItem } from '../types/content';
import { compressImageToWebP } from '../utils/imageCompress';
import { createId, dedupeTags, slugify } from '../utils/sanitize';

/* --------------------------------------------------------------------------
   1. Experience & Degree Editor Modal
   -------------------------------------------------------------------------- */
export function ExperienceEditorModal({
  initial,
  defaultKind = 'work',
  onClose,
}: {
  initial: ExperienceItem | null;
  defaultKind?: 'work' | 'study';
  onClose: () => void;
}) {
  const { data, saveExperience } = usePortfolio();
  const [kind, setKind] = useState<'work' | 'study'>(initial?.kind || defaultKind);
  const [title, setTitle] = useState(initial?.title || '');
  const [organization, setOrganization] = useState(initial?.organization || '');
  const [period, setPeriod] = useState(initial?.period || '');
  const [location, setLocation] = useState(initial?.location || '');
  const [summary, setSummary] = useState(initial?.summary || '');
  const [highlightsText, setHighlightsText] = useState((initial?.highlights || []).join('\n'));
  const [tagsText, setTagsText] = useState((initial?.tags || []).join(', '));
  const [published, setPublished] = useState(initial?.published ?? true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const item: ExperienceItem = {
      id: initial?.id || createId('exp'),
      kind,
      title: title.trim(),
      organization: organization.trim(),
      period: period.trim(),
      location: location.trim(),
      summary: summary.trim(),
      highlights: highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      tags: dedupeTags(tagsText.split(',')),
      published,
      order: initial?.order ?? data.experiences.length + 1,
    };
    await saveExperience(item);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal-panel" onSubmit={(e) => void handleSubmit(e)}>
        <div className="modal-header">
          <h3>{initial ? 'Edit Work / Study Entry' : 'Add Work or Degree Entry'}</h3>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="field">
              <label>Entry Type</label>
              <select className="select" value={kind} onChange={(e) => setKind(e.target.value as 'work' | 'study')}>
                <option value="work">Work Experience</option>
                <option value="study">Degree / Study / Certification</option>
              </select>
            </div>
            <div className="field">
              <label>Time Period</label>
              <input className="input" required placeholder="2023 — Present" value={period} onChange={(e) => setPeriod(e.target.value)} />
            </div>
            <div className="field">
              <label>Role / Degree Title *</label>
              <input className="input" required placeholder="e.g., Software Engineer or B.S. Computer Science" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="field">
              <label>Company / University *</label>
              <input className="input" required value={organization} onChange={(e) => setOrganization(e.target.value)} />
            </div>
            <div className="field">
              <label>Location</label>
              <input className="input" placeholder="Singapore / Remote" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div className="field">
              <label>Expertise Tags (powers Skill Lens)</label>
              <input className="input" placeholder="AI, Python, Cloud, Architecture" value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
            </div>
            <div className="field full">
              <label>Summary</label>
              <textarea className="textarea" value={summary} onChange={(e) => setSummary(e.target.value)} />
            </div>
            <div className="field full">
              <label>Key Highlights (one bullet per line)</label>
              <textarea className="textarea" value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.86rem' }}>
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            <span>Visible to public visitors</span>
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary"><Save size={14} /> Save Entry</button>
          </div>
        </div>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------------------
   2. GitHub Repo Enrichment Modal
   -------------------------------------------------------------------------- */
export function RepoEnrichModal({
  repo,
  onClose,
}: {
  repo: RepoItem;
  onClose: () => void;
}) {
  const { saveRepo, deleteRepo, showToast } = usePortfolio();
  const [description, setDescription] = useState(repo.description);
  const [homepage, setHomepage] = useState(repo.homepage);
  const [customTags, setCustomTags] = useState(repo.customTags.join(', '));
  const [coverImage, setCoverImage] = useState(repo.coverImage);
  const [pinned, setPinned] = useState(repo.pinned);
  const [published, setPublished] = useState(repo.published);
  const [writeup, setWriteup] = useState(
    repo.blocks.find((b) => b.type === 'text')?.type === 'text'
      ? (repo.blocks.find((b) => b.type === 'text') as Extract<RepoItem['blocks'][number], { type: 'text' }>).content
      : '',
  );

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file);
      const saved = await uploadStudioImage(res.dataUrl, repo.name);
      setCoverImage(saved ? saved.path : res.dataUrl);
      showToast(
        saved
          ? `Saved cover to ${saved.path} (${saved.sizeKB} KB WebP).`
          : `Repo cover compressed to ${res.sizeKB} KB WebP.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextBlocks = writeup.trim()
      ? repo.blocks.some((b) => b.type === 'text')
        ? repo.blocks.map((b) => (b.type === 'text' ? { ...b, content: writeup.trim() } : b))
        : [...repo.blocks, { id: createId('blk'), type: 'text' as const, content: writeup.trim() }]
      : repo.blocks;

    await saveRepo({
      ...repo,
      description: description.trim(),
      homepage: homepage.trim(),
      customTags: dedupeTags(customTags.split(',')),
      coverImage: coverImage.trim(),
      blocks: nextBlocks,
      pinned,
      published,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal-panel" onSubmit={(e) => void handleSubmit(e)}>
        <div className="modal-header">
          <div>
            <div className="section-kicker">Curate GitHub Repository</div>
            <h3>{repo.name}</h3>
          </div>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="field full">
              <label>Description</label>
              <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="field">
              <label>Custom Expertise Tags (added to GitHub topics)</label>
              <input className="input" placeholder="AI, Cloud, Architecture" value={customTags} onChange={(e) => setCustomTags(e.target.value)} />
            </div>
            <div className="field">
              <label>Live Demo URL (optional)</label>
              <input className="input" placeholder="https://..." value={homepage} onChange={(e) => setHomepage(e.target.value)} />
            </div>
            <div className="field full">
              <label>Cover Image (URL or Upload WebP)</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="input" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="https://... or upload" />
                <label className="btn btn-sm" style={{ flexShrink: 0 }}>
                  <Upload size={14} /> Upload
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => void handleUpload(e.target.files?.[0])} />
                </label>
              </div>
            </div>
            <div className="field full">
              <label>Project Case-Study Note (optional Markdown shown when clicked)</label>
              <textarea className="textarea" value={writeup} onChange={(e) => setWriteup(e.target.value)} placeholder="Explain what problem this repo solves and key architecture highlights..." />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
              <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
              <span>Published</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
              <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
              <span>Pinned</span>
            </label>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={async () => {
                await deleteRepo(repo.id);
                onClose();
              }}
            >
              <Trash2 size={13} /> Remove
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary"><Save size={14} /> Save Repo</button>
          </div>
        </div>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------------------
   3. Beyond Work Tab Manager Modal
   -------------------------------------------------------------------------- */
export function TabManagerModal({ onClose }: { onClose: () => void }) {
  const { data, updateSiteConfig, saveTab, deleteTab, reorderTabs } = usePortfolio();
  const [newLabel, setNewLabel] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIcon, setNewIcon] = useState<TabItem['icon']>('sparkles');
  const [dragTabId, setDragTabId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleAddTab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const slug = slugify(newLabel);
    const tab: TabItem = {
      id: createId('tab'),
      world: 'life',
      slug,
      label: newLabel.trim(),
      description: newDesc.trim() || `Personal posts & notes on ${newLabel.trim()}.`,
      icon: newIcon,
      enabled: true,
      order: data.tabs.length + 1,
    };
    await saveTab(tab);
    setNewLabel('');
    setNewDesc('');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <div className="section-kicker">Visibility &amp; Custom Tabs</div>
            <h3>Manage Beyond Work World &amp; Tabs</h3>
          </div>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Master Toggle */}
          <div className="bento-card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <strong>Master Beyond Work Switch</strong>
              <p style={{ fontSize: '0.84rem', marginTop: 2 }}>
                Turn OFF to hide the entire &ldquo;Beyond Work&rdquo; world from public visitors (strict recruiter mode).
              </p>
            </div>
            <button
              type="button"
              className={`inline-eye-btn ${data.siteConfig.beyondWorkEnabled ? 'is-on' : 'is-off'}`}
              onClick={() =>
                void updateSiteConfig({
                  ...data.siteConfig,
                  beyondWorkEnabled: !data.siteConfig.beyondWorkEnabled,
                })
              }
              title={data.siteConfig.beyondWorkEnabled ? 'Hide Beyond Work from visitors' : 'Show Beyond Work to visitors'}
              aria-label="Toggle Beyond Work visibility"
            >
              {data.siteConfig.beyondWorkEnabled ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </div>

          {/* Existing Tabs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h4 style={{ fontSize: '0.9rem' }}>Personal Tabs ({data.tabs.length}) — Drag to reorder</h4>
            {data.tabs.map((tab) => (
              <div
                key={tab.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', tab.id);
                  setDragTabId(tab.id);
                }}
                onDragOver={(e) => {
                  if (!dragTabId || dragTabId === tab.id) return;
                  e.preventDefault();
                  if (dragOverId !== tab.id) setDragOverId(tab.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === tab.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragTabId && dragTabId !== tab.id) {
                    void reorderTabs(dragTabId, tab.id);
                  }
                  setDragTabId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDragTabId(null);
                  setDragOverId(null);
                }}
                className={`block-editor-card ${!tab.enabled ? 'is-hidden-draft' : ''} ${
                  dragTabId === tab.id ? 'is-dragging' : ''
                } ${dragOverId === tab.id && dragTabId !== tab.id ? 'is-drag-over' : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="drag-handle" title="Drag to reorder">
                    <GripVertical size={15} />
                  </span>
                  <div>
                    <strong>{tab.label}</strong>{' '}
                    <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      /{tab.slug}
                    </span>
                    <p style={{ fontSize: '0.82rem', marginTop: 2 }}>{tab.description}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`inline-eye-btn ${tab.enabled ? 'is-on' : 'is-off'}`}
                    onClick={() => void saveTab({ ...tab, enabled: !tab.enabled })}
                    title={tab.enabled ? `Hide "${tab.label}" from visitors` : `Show "${tab.label}" to visitors`}
                    aria-label={`Toggle ${tab.label} visibility`}
                  >
                    {tab.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => void deleteTab(tab.id)}
                    aria-label={`Delete tab ${tab.label}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Custom Tab */}
          <form onSubmit={(e) => void handleAddTab(e)} className="block-editor-card">
            <h4 style={{ fontSize: '0.9rem' }}>Add a New Custom Tab (Books, Travel, Photography, etc.)</h4>
            <div className="form-grid">
              <input
                className="input"
                required
                placeholder="Tab Name (e.g., Reading List)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
              />
              <select
                className="select"
                value={newIcon}
                onChange={(e) => setNewIcon(e.target.value as TabItem['icon'])}
              >
                <option value="sparkles">Sparkles</option>
                <option value="utensils">Cooking / Food</option>
                <option value="gamepad">Games</option>
                <option value="coffee">Coffee / Craft</option>
                <option value="book">Books / Reading</option>
                <option value="camera">Photography</option>
                <option value="compass">Travel / Outdoors</option>
                <option value="music">Music</option>
                <option value="wrench">Craft / Builds</option>
              </select>
              <input
                className="input field full"
                placeholder="Short description shown on the tab banner"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              <Plus size={14} /> Create Custom Tab
            </button>
          </form>
        </div>

        <div className="modal-footer">
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Changes save immediately.
          </span>
          <button type="button" className="btn" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   4. Profile, LinkedIn, GitHub & Resume Settings Modal
   -------------------------------------------------------------------------- */
export function SiteSettingsModal({ onClose }: { onClose: () => void }) {
  const { data, updateSiteConfig } = usePortfolio();
  const [form, setForm] = useState<SiteConfig>(data.siteConfig);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSiteConfig(form);
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal-panel" onSubmit={(e) => void handleSubmit(e)}>
        <div className="modal-header">
          <div>
            <div className="section-kicker">Site Configuration</div>
            <h3>Profile, LinkedIn, GitHub &amp; Resume PDF</h3>
          </div>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <div className="field">
              <label>Display Name</label>
              <input className="input" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
            </div>
            <div className="field">
              <label>Brand Handle (Top-Left)</label>
              <input className="input" value={form.brandHandle} onChange={(e) => setForm({ ...form, brandHandle: e.target.value })} />
            </div>
            <div className="field full">
              <label>Hero Headline</label>
              <input className="input" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} />
            </div>
            <div className="field">
              <label>Role Subheadline</label>
              <input className="input" value={form.subheadline} onChange={(e) => setForm({ ...form, subheadline: e.target.value })} />
            </div>
            <div className="field">
              <label>Location</label>
              <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="field full">
              <label>Bio</label>
              <textarea className="textarea" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </div>
            <div className="field">
              <label>GitHub Username (for Repo Auto-Sync)</label>
              <input className="input" value={form.githubUsername} onChange={(e) => setForm({ ...form, githubUsername: e.target.value })} />
            </div>
            <div className="field">
              <label>LinkedIn Profile URL</label>
              <input className="input" value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} />
            </div>
            <div className="field full">
              <label>Resume PDF Path or URL (default: ./resume.pdf)</label>
              <input className="input" value={form.resumePdfUrl} onChange={(e) => setForm({ ...form, resumePdfUrl: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary"><Save size={14} /> Save Profile</button>
        </div>
      </form>
    </div>
  );
}
