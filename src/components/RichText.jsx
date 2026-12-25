import { Fragment } from 'react';

function resolveHref(href) {
  if (!href) return '#';
  if (href.startsWith('/')) return `https://www.plonkit.net${href}`;
  return href;
}

function renderInline(text, keyPrefix = '') {
  // Order matters: **bold**, [label](url), `code`, _italic_
  const regex = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|`[^`]+`|_[^_]+_)/g;
  const parts = text.split(regex).filter((p) => p !== '');
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('[')) {
      const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (m) {
        const href = resolveHref(m[2]);
        return (
          <a key={key} href={href} target="_blank" rel="noreferrer">
            {m[1]}
          </a>
        );
      }
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={key}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

/**
 * Lightweight markdown renderer for Plonk It tip text.
 * Handles paragraphs, "- " bullets (two levels deep) and inline bold/links/code/italics.
 */
export default function RichText({ text = [], className = '' }) {
  const blocks = [];
  let list = null;

  const flushList = () => {
    if (list) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className={list.nested ? 'rich-list rich-list--nested' : 'rich-list'}>
          {list.items.map((it, i) => (
            <li key={i}>{renderInline(it, `li-${blocks.length}-${i}`)}</li>
          ))}
        </ul>,
      );
      list = null;
    }
  };

  text.forEach((raw, idx) => {
    const line = String(raw ?? '').trim();
    if (!line) return;
    const nested = /^-\s+- /.test(line) || /^-\s+-\s+/.test(line);
    const bullet = /^-\s+/.test(line);
    if (bullet) {
      const content = nested ? line.replace(/^-\s+-\s+/, '') : line.replace(/^-\s+/, '');
      if (list && list.nested !== nested) flushList();
      if (!list) list = { nested, items: [] };
      list.items.push(content);
      return;
    }
    flushList();
    blocks.push(
      <p key={`p-${idx}`} className="rich-p">
        {renderInline(line, `p-${idx}`)}
      </p>,
    );
  });
  flushList();

  return <div className={`rich ${className}`}>{blocks}</div>;
}
