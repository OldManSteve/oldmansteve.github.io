import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Code2,
  Copy,
  GripVertical,
  Heading2,
  Image as ImageIcon,
  ListChecks,
  MessageSquare,
  Plus,
  Save,
  Star,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { buildPresetBlocks, type BlockPresetKey } from '../data/seedData';
import { uploadStudioImage } from '../services/studio';
import type { ContentBlock, PostItem, WorldMode } from '../types/content';
import { compressImageToWebP } from '../utils/imageCompress';
import { createId, dedupeTags, safeUrl } from '../utils/sanitize';
import { BlockRenderer } from './BlockRenderer';

interface BlockBuilderModalProps {
  initialPost: PostItem | null;
  defaults: { world: WorldMode; tabSlug: string };
  onClose: () => void;
}

const BLOCK_TYPE_META: { type: ContentBlock['type']; label: string; icon: React.ReactNode }[] = [
  { type: 'heading', label: 'Heading', icon: <Heading2 size={13} /> },
  { type: 'text', label: 'Text', icon: <Type size={13} /> },
  { type: 'image', label: 'Image', icon: <ImageIcon size={13} /> },
  { type: 'code', label: 'Code', icon: <Code2 size={13} /> },
  { type: 'checklist', label: 'Checklist', icon: <CheckSquare size={13} /> },
  { type: 'rating', label: 'Rating', icon: <Star size={13} /> },
  { type: 'specs', label: 'Specs', icon: <ListChecks size={13} /> },
  { type: 'callout', label: 'Callout', icon: <MessageSquare size={13} /> },
];

function createEmptyBlock(type: ContentBlock['type']): ContentBlock {
  const id = createId('blk');
  switch (type) {
    case 'heading':
      return { id, type: 'heading', level: 2, text: 'Section Heading' };
    case 'text':
      return { id, type: 'text', content: '' };
    case 'image':
      return { id, type: 'image', src: '', caption: '' };
    case 'code':
      return { id, type: 'code', language: 'typescript', code: '' };
    case 'checklist':
      return {
        id,
        type: 'checklist',
        title: 'Checklist',
        items: [{ id: createId('chk'), text: 'First item', checked: false }],
      };
    case 'rating':
      return {
        id,
        type: 'rating',
        score: 9,
        maxScore: 10,
        label: 'Rating',
        status: 'Completed',
      };
    case 'specs':
      return {
        id,
        type: 'specs',
        items: [
          { id: createId('sp'), label: 'Key', value: 'Value' },
          { id: createId('sp'), label: 'Time', value: '20 min' },
        ],
      };
    case 'callout':
      return {
        id,
        type: 'callout',
        tone: 'tip',
        title: 'Note',
        text: '',
      };
  }
}

export function BlockBuilderModal({
  initialPost,
  defaults,
  onClose,
}: BlockBuilderModalProps) {
  const { data, savePost, showToast } = usePortfolio();
  const isEditing = Boolean(initialPost);

  const [world, setWorld] = useState<WorldMode>(initialPost?.world || defaults.world);
  const [tabSlug, setTabSlug] = useState<string>(
    initialPost?.tabSlug ||
      (defaults.world === 'life'
        ? defaults.tabSlug || data.tabs[0]?.slug || 'recipes'
        : 'blog'),
  );
  const [category, setCategory] = useState<string>(
    initialPost?.category || (defaults.world === 'life' ? 'Recipe' : 'New Learning'),
  );
  const [title, setTitle] = useState<string>(initialPost?.title || '');
  const [subtitle, setSubtitle] = useState<string>(initialPost?.subtitle || '');
  const [tagsInput, setTagsInput] = useState<string>((initialPost?.tags || []).join(', '));
  const [coverImage, setCoverImage] = useState<string>(initialPost?.coverImage || '');
  const [coverMeta, setCoverMeta] = useState<string>('');
  const [featured, setFeatured] = useState<boolean>(initialPost?.featured ?? false);
  const [published, setPublished] = useState<boolean>(initialPost?.published ?? true);
  const [blocks, setBlocks] = useState<ContentBlock[]>(
    initialPost?.blocks?.length ? initialPost.blocks : buildPresetBlocks('blank'),
  );
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const handleWorldChange = (nextWorld: WorldMode) => {
    setWorld(nextWorld);
    if (nextWorld === 'portfolio') {
      setTabSlug('blog');
      if (category === 'Recipe' || category === 'Game Log') setCategory('New Learning');
    } else {
      const firstSlug = data.tabs[0]?.slug || 'recipes';
      setTabSlug(firstSlug);
      if (category === 'New Learning' || category === 'Project' || category === 'News') {
        setCategory(firstSlug === 'games' ? 'Game Log' : 'Recipe');
      }
    }
  };

  const applyPreset = (preset: BlockPresetKey) => {
    setBlocks(buildPresetBlocks(preset));
    if (preset === 'recipe') {
      setWorld('life');
      setTabSlug(data.tabs.find((t) => t.slug === 'recipes')?.slug || data.tabs[0]?.slug || 'recipes');
      setCategory('Recipe');
    } else if (preset === 'game') {
      setWorld('life');
      setTabSlug(data.tabs.find((t) => t.slug === 'games')?.slug || data.tabs[0]?.slug || 'games');
      setCategory('Game Log');
    } else if (preset === 'project') {
      setWorld('portfolio');
      setTabSlug('blog');
      setCategory('Project');
    }
    showToast(`Applied ${preset} starter blocks.`);
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file);
      const saved = await uploadStudioImage(res.dataUrl, title || 'cover');
      if (saved) {
        setCoverImage(saved.path);
        setCoverMeta(`Saved to ${saved.path} (${saved.sizeKB} KB WebP)`);
      } else {
        setCoverImage(res.dataUrl);
        setCoverMeta(`Compressed to ${res.sizeKB} KB (${res.width}×${res.height})`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image compression failed.');
    }
  };

  const handleBlockImageUpload = async (blockId: string, file: File | undefined) => {
    if (!file) return;
    try {
      const res = await compressImageToWebP(file);
      const saved = await uploadStudioImage(res.dataUrl, title || 'block');
      const finalSrc = saved ? saved.path : res.dataUrl;
      setBlocks((prev) =>
        prev.map((b) => (b.id === blockId && b.type === 'image' ? { ...b, src: finalSrc } : b)),
      );
      showToast(
        saved
          ? `Saved image to ${saved.path} (${saved.sizeKB} KB WebP).`
          : `Image compressed to ${res.sizeKB} KB WebP.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image compression failed.');
    }
  };

  const updateBlock = (idx: number, next: ContentBlock) => {
    setBlocks((prev) => prev.map((b, i) => (i === idx ? next : b)));
  };

  const moveBlock = (from: number, to: number) => {
    if (to < 0 || to >= blocks.length || from === to) return;
    setBlocks((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  };

  const duplicateBlock = (idx: number) => {
    setBlocks((prev) => {
      const clone = JSON.parse(JSON.stringify(prev[idx])) as ContentBlock;
      clone.id = createId('blk');
      const copy = [...prev];
      copy.splice(idx + 1, 0, clone);
      return copy;
    });
  };

  const removeBlock = (idx: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Please enter a post title before saving.');
      return;
    }
    setSaving(true);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const post: PostItem = {
        id: initialPost?.id || createId('post'),
        world,
        tabSlug: world === 'portfolio' ? 'blog' : tabSlug,
        category: category.trim() || (world === 'portfolio' ? 'New Learning' : 'Personal'),
        title: title.trim(),
        subtitle: subtitle.trim(),
        coverImage: coverImage.trim(),
        tags: dedupeTags(tagsInput.split(',')),
        blocks,
        featured,
        published,
        createdAt: initialPost?.createdAt || today,
        updatedAt: today,
      };
      await savePost(post);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const previewCover = safeUrl(coverImage, true);
  const previewTags = dedupeTags(tagsInput.split(','));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit Post in Block Builder' : 'New Post Block Builder'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-panel wide" onSubmit={(e) => void handleSubmit(e)}>
        <div className="modal-header">
          <div>
            <div className="section-kicker">Notion-Style Modular Form Builder</div>
            <h3>{isEditing ? `Editing: ${initialPost?.title}` : 'Create New Post'}</h3>
          </div>
          <button type="button" className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Close builder">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {!isEditing && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                1-Click Starter Preset:
              </span>
              {(
                [
                  ['blank', 'Blank Post'],
                  ['project', 'Project Case Study'],
                  ['recipe', 'Cooking Recipe'],
                  ['game', 'Game Review'],
                ] as [BlockPresetKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className="btn btn-sm"
                  onClick={() => applyPreset(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="builder-split">
            {/* LEFT PANE: FORM + MODULAR BLOCK CANVAS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="bb-world">World</label>
                  <select
                    id="bb-world"
                    className="select"
                    value={world}
                    onChange={(e) => handleWorldChange(e.target.value as WorldMode)}
                  >
                    <option value="portfolio">Portfolio (Career &amp; Tech)</option>
                    <option value="life">Beyond Work (Personal Life)</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="bb-tab">Destination Tab</label>
                  {world === 'portfolio' ? (
                    <input id="bb-tab" className="input" value="Blog & Learnings" disabled />
                  ) : (
                    <select
                      id="bb-tab"
                      className="select"
                      value={tabSlug}
                      onChange={(e) => setTabSlug(e.target.value)}
                    >
                      {data.tabs.map((t) => (
                        <option key={t.id} value={t.slug}>
                          {t.label} {!t.enabled ? '(Hidden)' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="field full">
                  <label htmlFor="bb-title">Title *</label>
                  <input
                    id="bb-title"
                    className="input"
                    required
                    placeholder="e.g., Crispy Chili Garlic Ramen or Building Resilient AI Agents"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="bb-subtitle">Subtitle / Summary</label>
                  <input
                    id="bb-subtitle"
                    className="input"
                    placeholder="Short 1-2 sentence hook displayed on the card"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="bb-category">Category</label>
                  <input
                    id="bb-category"
                    className="input"
                    list="category-suggestions"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  />
                  <datalist id="category-suggestions">
                    <option value="Project" />
                    <option value="New Learning" />
                    <option value="News" />
                    <option value="Recipe" />
                    <option value="Game Log" />
                    <option value="Hobby" />
                  </datalist>
                </div>

                <div className="field">
                  <label htmlFor="bb-tags">Tags (comma-separated)</label>
                  <input
                    id="bb-tags"
                    className="input"
                    placeholder="AI, Python, Cloud"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                  />
                </div>

                <div className="field full">
                  <label htmlFor="bb-cover">Cover Image (URL or Drag &amp; Drop Auto-WebP)</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="bb-cover"
                      className="input"
                      placeholder="https://... or ./assets/... or drop image below"
                      value={coverImage}
                      onChange={(e) => {
                        setCoverImage(e.target.value);
                        setCoverMeta('');
                      }}
                    />
                    <label className="btn btn-sm" style={{ flexShrink: 0 }}>
                      <Upload size={14} />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => void handleCoverUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <div
                    className="dropzone"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handleCoverUpload(e.dataTransfer.files?.[0]);
                    }}
                  >
                    Drop a cover photo here — auto-compressed to WebP &amp; saved directly into <code>public/assets/</code>
                    {coverMeta && (
                      <div className="mono" style={{ marginTop: 4, color: 'var(--accent-secondary-text)' }}>
                        {coverMeta}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Modular Block List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <h4 style={{ fontSize: '0.92rem' }}>Content Blocks ({blocks.length}) — Drag or ↑↓ to reorder</h4>
                </div>

                {blocks.map((block, idx) => (
                  <div
                    key={block.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIdx !== null) moveBlock(dragIdx, idx);
                      setDragIdx(null);
                    }}
                    onDragEnd={() => setDragIdx(null)}
                    className={`block-editor-card ${dragIdx === idx ? 'dragging' : ''}`}
                  >
                    <div className="block-editor-head">
                      <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', fontWeight: 700, color: 'var(--accent-text)', textTransform: 'uppercase' }}>
                        <GripVertical size={14} />
                        {block.type}
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button type="button" className="btn btn-sm btn-ghost" onClick={() => moveBlock(idx, idx - 1)} disabled={idx === 0} aria-label="Move block up">
                          <ArrowUp size={13} />
                        </button>
                        <button type="button" className="btn btn-sm btn-ghost" onClick={() => moveBlock(idx, idx + 1)} disabled={idx === blocks.length - 1} aria-label="Move block down">
                          <ArrowDown size={13} />
                        </button>
                        <button type="button" className="btn btn-sm btn-ghost" onClick={() => duplicateBlock(idx)} aria-label="Duplicate block">
                          <Copy size={13} />
                        </button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => removeBlock(idx)} aria-label="Remove block">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {block.type === 'heading' && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <select
                          className="select"
                          style={{ width: 92 }}
                          value={block.level}
                          onChange={(e) =>
                            updateBlock(idx, { ...block, level: Number(e.target.value) as 2 | 3 })
                          }
                        >
                          <option value={2}>H2</option>
                          <option value={3}>H3</option>
                        </select>
                        <input
                          className="input"
                          value={block.text}
                          onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })}
                          placeholder="Section heading"
                        />
                      </div>
                    )}

                    {block.type === 'text' && (
                      <textarea
                        className="textarea"
                        value={block.content}
                        onChange={(e) => updateBlock(idx, { ...block, content: e.target.value })}
                        placeholder="Write paragraph text (supports **bold**, *italic*, `code`, [label](https://...))"
                      />
                    )}

                    {block.type === 'image' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            className="input"
                            value={block.src}
                            onChange={(e) => updateBlock(idx, { ...block, src: e.target.value })}
                            placeholder="Image URL or upload →"
                          />
                          <label className="btn btn-sm" style={{ flexShrink: 0 }}>
                            <Upload size={13} />
                            <span>WebP</span>
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={(e) =>
                                void handleBlockImageUpload(block.id, e.target.files?.[0])
                              }
                            />
                          </label>
                        </div>
                        <input
                          className="input"
                          value={block.caption || ''}
                          onChange={(e) => updateBlock(idx, { ...block, caption: e.target.value })}
                          placeholder="Optional caption"
                        />
                      </div>
                    )}

                    {block.type === 'code' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <input
                          className="input"
                          value={block.language}
                          onChange={(e) => updateBlock(idx, { ...block, language: e.target.value })}
                          placeholder="Language (python, typescript, bash...)"
                        />
                        <textarea
                          className="textarea mono"
                          value={block.code}
                          onChange={(e) => updateBlock(idx, { ...block, code: e.target.value })}
                          placeholder="Paste code snippet..."
                        />
                      </div>
                    )}

                    {block.type === 'checklist' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <input
                          className="input"
                          value={block.title}
                          onChange={(e) => updateBlock(idx, { ...block, title: e.target.value })}
                          placeholder="Checklist title (e.g., Ingredients or Milestones)"
                        />
                        {block.items.map((item, itemIdx) => (
                          <div key={item.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="checkbox"
                              checked={item.checked}
                              onChange={(e) => {
                                const items = block.items.map((it, i) =>
                                  i === itemIdx ? { ...it, checked: e.target.checked } : it,
                                );
                                updateBlock(idx, { ...block, items });
                              }}
                            />
                            <input
                              className="input"
                              value={item.text}
                              onChange={(e) => {
                                const items = block.items.map((it, i) =>
                                  i === itemIdx ? { ...it, text: e.target.value } : it,
                                );
                                updateBlock(idx, { ...block, items });
                              }}
                            />
                            <button
                              type="button"
                              className="btn btn-sm btn-ghost"
                              onClick={() =>
                                updateBlock(idx, {
                                  ...block,
                                  items: block.items.filter((_, i) => i !== itemIdx),
                                })
                              }
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ alignSelf: 'flex-start' }}
                          onClick={() =>
                            updateBlock(idx, {
                              ...block,
                              items: [...block.items, { id: createId('chk'), text: '', checked: false }],
                            })
                          }
                        >
                          <Plus size={12} /> Add Checklist Row
                        </button>
                      </div>
                    )}

                    {block.type === 'rating' && (
                      <div className="form-grid">
                        <input
                          className="input"
                          type="number"
                          step="0.1"
                          value={block.score}
                          onChange={(e) =>
                            updateBlock(idx, { ...block, score: Number(e.target.value) })
                          }
                          placeholder="Score"
                        />
                        <input
                          className="input"
                          type="number"
                          value={block.maxScore}
                          onChange={(e) =>
                            updateBlock(idx, { ...block, maxScore: Number(e.target.value) || 10 })
                          }
                          placeholder="Max Score (e.g., 10)"
                        />
                        <input
                          className="input"
                          value={block.label}
                          onChange={(e) => updateBlock(idx, { ...block, label: e.target.value })}
                          placeholder="Label (e.g., Personal Verdict)"
                        />
                        <input
                          className="input"
                          value={block.status}
                          onChange={(e) => updateBlock(idx, { ...block, status: e.target.value })}
                          placeholder="Status (Playing, Completed...)"
                        />
                      </div>
                    )}

                    {block.type === 'specs' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {block.items.map((sp, spIdx) => (
                          <div key={sp.id} style={{ display: 'flex', gap: 6 }}>
                            <input
                              className="input"
                              value={sp.label}
                              placeholder="Label (e.g., Prep Time)"
                              onChange={(e) => {
                                const items = block.items.map((it, i) =>
                                  i === spIdx ? { ...it, label: e.target.value } : it,
                                );
                                updateBlock(idx, { ...block, items });
                              }}
                            />
                            <input
                              className="input"
                              value={sp.value}
                              placeholder="Value (e.g., 15 min)"
                              onChange={(e) => {
                                const items = block.items.map((it, i) =>
                                  i === spIdx ? { ...it, value: e.target.value } : it,
                                );
                                updateBlock(idx, { ...block, items });
                              }}
                            />
                            <button
                              type="button"
                              className="btn btn-sm btn-ghost"
                              onClick={() =>
                                updateBlock(idx, {
                                  ...block,
                                  items: block.items.filter((_, i) => i !== spIdx),
                                })
                              }
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ alignSelf: 'flex-start' }}
                          onClick={() =>
                            updateBlock(idx, {
                              ...block,
                              items: [...block.items, { id: createId('sp'), label: '', value: '' }],
                            })
                          }
                        >
                          <Plus size={12} /> Add Spec Field
                        </button>
                      </div>
                    )}

                    {block.type === 'callout' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <select
                            className="select"
                            style={{ width: 130 }}
                            value={block.tone}
                            onChange={(e) =>
                              updateBlock(idx, {
                                ...block,
                                tone: e.target.value as 'info' | 'tip' | 'highlight',
                              })
                            }
                          >
                            <option value="info">Info</option>
                            <option value="tip">Tip</option>
                            <option value="highlight">Highlight</option>
                          </select>
                          <input
                            className="input"
                            value={block.title}
                            onChange={(e) => updateBlock(idx, { ...block, title: e.target.value })}
                            placeholder="Callout title"
                          />
                        </div>
                        <textarea
                          className="textarea"
                          value={block.text}
                          onChange={(e) => updateBlock(idx, { ...block, text: e.target.value })}
                          placeholder="Callout text..."
                        />
                      </div>
                    )}
                  </div>
                ))}

                {/* Add Block Bar */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 6 }}>
                  {BLOCK_TYPE_META.map((bm) => (
                    <button
                      key={bm.type}
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setBlocks((prev) => [...prev, createEmptyBlock(bm.type)])}
                    >
                      {bm.icon}
                      <span>+ {bm.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT PANE: LIVE SIDE-BY-SIDE PREVIEW */}
            <div
              className="bento-card"
              style={{ position: 'sticky', top: 0, maxHeight: '68vh', overflowY: 'auto' }}
            >
              <div className="section-kicker" style={{ marginBottom: 12 }}>
                Live Preview
              </div>
              {previewCover && (
                <figure className="block-figure" style={{ marginBottom: 16 }}>
                  <img src={previewCover} alt="Cover preview" />
                </figure>
              )}
              <span className="badge">{category || 'Category'}</span>
              <h2 style={{ marginTop: 10 }}>{title || 'Untitled Post'}</h2>
              {subtitle && <p style={{ marginTop: 6, fontSize: '0.9rem' }}>{subtitle}</p>}
              {previewTags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                  {previewTags.map((tg) => (
                    <span key={tg} className="tag-pill">
                      {tg}
                    </span>
                  ))}
                </div>
              )}
              <hr
                style={{
                  border: 'none',
                  borderTop: '1px solid var(--border-hairline)',
                  margin: '16px 0',
                }}
              />
              <BlockRenderer blocks={blocks} />
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.86rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
              />
              <span>Published (Visible to Visitors)</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.86rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
              />
              <span>Featured</span>
            </label>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button id="save-post-btn" type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Saving…' : published ? 'Publish Post' : 'Save Draft'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
