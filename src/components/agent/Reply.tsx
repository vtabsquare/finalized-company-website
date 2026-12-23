import React from 'react';
import { safePath } from './logic.mjs';
export type ChatAction =
  | { type: 'open_product'; label: string; productId: string; section?: 'video' | 'demo' | 'how' }
  | { type: 'send_enquiry'; label: string; interest: string }
  | { type: 'book_demo'; label: string; interest: string }
  | { type: 'open_page'; label: string; path: string }
  | { type: 'contact'; label: string };

/** Bold and links inside one line. Only site paths and the company email become links. */
function renderInline(text: string, onLink: (href: string) => void, keyBase: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1])
      parts.push(
        <strong key={`${keyBase}-b${i++}`} className="font-semibold">
          {m[1]}
        </strong>,
      );
    else {
      const href = m[3];
      if (safePath(href) || href.toLowerCase() === 'mailto:information@vtabsquare.com') {
        parts.push(
          <a
            key={`${keyBase}-a${i++}`}
            href={href}
            onClick={(e) => {
              if (href.startsWith('/')) {
                e.preventDefault();
                onLink(href);
              }
            }}
            className="underline underline-offset-2 text-blue-400 hover:text-blue-300"
          >
            {m[2]}
          </a>,
        );
      } else parts.push(m[2]);
    }
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Paragraphs and bullet or numbered lists. */
export function RichText({ text, onLink }: { text: string; onLink: (href: string) => void }) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split('\n');
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? 'ol' : 'ul';
    blocks.push(
      <Tag
        key={`l${blocks.length}`}
        className={`${list.ordered ? 'list-decimal' : 'list-disc'} pl-4 space-y-1`}
      >
        {list.items.map((it, j) => (
          <li key={j}>{renderInline(it, onLink, `l${blocks.length}-${j}`)}</li>
        ))}
      </Tag>,
    );
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (!list || list.ordered !== ordered) {
        flush();
        list = { ordered, items: [] };
      }
      list.items.push((bullet || numbered)![1]);
      continue;
    }
    flush();
    if (line.trim())
      blocks.push(<p key={`p${blocks.length}`}>{renderInline(line, onLink, `p${blocks.length}`)}</p>);
  }
  flush();
  return <div className="space-y-2">{blocks}</div>;
}
