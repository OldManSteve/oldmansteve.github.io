import { Check, Copy, Info, Lightbulb, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import type { ContentBlock } from '../types/content';
import { parseInlineMarkdown, safeUrl } from '../utils/sanitize';

function InlineMarkdownText({ text }: { text: string }) {
  const tokens = parseInlineMarkdown(text);
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'bold') return <strong key={idx}>{tok.value}</strong>;
        if (tok.type === 'italic') return <em key={idx}>{tok.value}</em>;
        if (tok.type === 'code') {
          return (
            <code key={idx} className="block-inline-code">
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'link') {
          return (
            <a key={idx} href={tok.href} target="_blank" rel="noopener noreferrer">
              {tok.label}
            </a>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </>
  );
}

function InteractiveChecklist({
  block,
}: {
  block: Extract<ContentBlock, { type: 'checklist' }>;
}) {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of block.items) {
      initial[item.id] = item.checked;
    }
    return initial;
  });

  const doneCount = block.items.filter((i) => checkedMap[i.id]).length;

  return (
    <div className="block-checklist">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <h4 style={{ fontSize: '0.94rem' }}>{block.title || 'Checklist'}</h4>
        <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {doneCount}/{block.items.length} done
        </span>
      </div>
      {block.items.map((item) => {
        const isChecked = Boolean(checkedMap[item.id]);
        return (
          <label key={item.id} className={`checklist-row ${isChecked ? 'checked' : ''}`}>
            <input
              type="checkbox"
              checked={isChecked}
              onChange={() =>
                setCheckedMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
              }
            />
            <span>
              <InlineMarkdownText text={item.text} />
            </span>
          </label>
        );
      })}
    </div>
  );
}

function CodeBlockView({ block }: { block: Extract<ContentBlock, { type: 'code' }> }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(block.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures gracefully
    }
  };

  return (
    <div className="block-code-wrap">
      <div className="block-code-head">
        <span>{block.language || 'code'}</span>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => void handleCopy()}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="block-code-pre">
        <code>{block.code}</code>
      </pre>
    </div>
  );
}

export function BlockRenderer({ blocks }: { blocks: ContentBlock[] }) {
  if (!blocks || blocks.length === 0) {
    return (
      <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
        No content blocks added yet.
      </p>
    );
  }

  return (
    <div className="block-stack">
      {blocks.map((block) => {
        switch (block.type) {
          case 'heading':
            return block.level === 2 ? (
              <h2 key={block.id} style={{ marginTop: 6 }}>
                {block.text}
              </h2>
            ) : (
              <h3 key={block.id} style={{ marginTop: 4 }}>
                {block.text}
              </h3>
            );

          case 'text':
            return (
              <p key={block.id} className="block-text">
                <InlineMarkdownText text={block.content} />
              </p>
            );

          case 'image': {
            const validSrc = safeUrl(block.src, true);
            if (!validSrc) return null;
            return (
              <figure key={block.id} className="block-figure">
                <img src={validSrc} alt={block.caption || 'Post visual'} loading="lazy" />
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          }

          case 'code':
            return <CodeBlockView key={block.id} block={block} />;

          case 'checklist':
            return <InteractiveChecklist key={block.id} block={block} />;

          case 'rating': {
            const max = Math.max(1, block.maxScore || 10);
            const pct = Math.min(100, Math.max(0, (block.score / max) * 100));
            return (
              <div key={block.id} className="block-rating">
                <div>
                  <div className="spec-label">{block.label || 'Rating'}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                    <span className="rating-score">{block.score}</span>
                    <span className="mono" style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                      / {max}
                    </span>
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span className="badge badge-secondary">
                      <Star size={12} fill="currentColor" />
                      {block.status || 'Rated'}
                    </span>
                    <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {Math.round(pct)}%
                    </span>
                  </div>
                  <div
                    style={{
                      height: 7,
                      borderRadius: 999,
                      background: 'var(--bg-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: 'var(--accent)',
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          }

          case 'specs':
            return (
              <div key={block.id} className="block-specs">
                {block.items.map((item) => (
                  <div key={item.id} className="spec-cell">
                    <div className="spec-label">{item.label}</div>
                    <div className="spec-value">{item.value}</div>
                  </div>
                ))}
              </div>
            );

          case 'callout': {
            const Icon =
              block.tone === 'tip' ? Lightbulb : block.tone === 'highlight' ? Sparkles : Info;
            return (
              <div key={block.id} className={`block-callout ${block.tone}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <Icon size={15} style={{ color: 'var(--accent)' }} />
                  <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                    {block.title}
                  </strong>
                </div>
                <p style={{ fontSize: '0.89rem' }}>
                  <InlineMarkdownText text={block.text} />
                </p>
              </div>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}
