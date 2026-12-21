import React from 'react';
import { isSafeHref } from '../lib/bengali.ts';

interface SafeRichTextProps {
  content: string;
  fontSizeClass?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches **bold**, *italic*, or [label](url)
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-slate-900 dark:text-slate-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && isSafeHref(linkMatch[2])) {
        nodes.push(
          <a
            key={`l-${keyIdx++}`}
            href={linkMatch[2]}
            target={linkMatch[2].startsWith('http') ? '_blank' : undefined}
            rel={linkMatch[2].startsWith('http') ? 'noopener noreferrer' : undefined}
            className="text-red-700 dark:text-red-400 underline underline-offset-4 hover:text-red-800 dark:hover:text-red-300"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function SafeRichText({ content, fontSizeClass = 'text-[17px]' }: SafeRichTextProps) {
  const blocks = content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className={`space-y-5 font-serif leading-[1.9] text-slate-800 dark:text-slate-200 ${fontSizeClass}`}>
      {blocks.map((block, index) => {
        if (block.startsWith('### ')) {
          return (
            <h3
              key={index}
              className="text-xl font-bold text-slate-950 dark:text-slate-50 pt-2 leading-snug"
            >
              {renderInline(block.slice(4))}
            </h3>
          );
        }
        if (block.startsWith('## ')) {
          return (
            <h2
              key={index}
              className="text-2xl font-bold text-slate-950 dark:text-slate-50 pt-3 pb-1 border-b border-slate-200 dark:border-slate-800 leading-snug"
            >
              {renderInline(block.slice(3))}
            </h2>
          );
        }
        if (block.startsWith('> ')) {
          const quoteText = block
            .split('\n')
            .map((line) => line.replace(/^>\s?/, ''))
            .join(' ');
          return (
            <blockquote
              key={index}
              className="my-7 py-6 px-4 md:px-8 border-y border-slate-300 dark:border-slate-700 text-center text-xl md:text-2xl italic font-medium text-slate-900 dark:text-slate-100 leading-relaxed"
            >
              {renderInline(quoteText)}
            </blockquote>
          );
        }
        const imgMatch = block.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (imgMatch && isSafeHref(imgMatch[2])) {
          return (
            <figure key={index} className="my-6">
              <img
                src={imgMatch[2]}
                alt={imgMatch[1] || 'সংবাদের ছবি'}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full rounded-sm object-cover max-h-[520px]"
              />
              {imgMatch[1] && (
                <figcaption className="mt-2 text-xs font-sans text-slate-500 dark:text-slate-400">
                  {imgMatch[1]}
                </figcaption>
              )}
            </figure>
          );
        }
        const lines = block.split('\n');
        if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
          return (
            <ul key={index} className="list-disc pl-6 space-y-2">
              {lines.map((line, liIdx) => (
                <li key={liIdx}>{renderInline(line.trim().replace(/^[-*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p
            key={index}
            className={
              index === 0
                ? 'first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-[0.9] first-letter:text-slate-950 dark:first-letter:text-white'
                : undefined
            }
          >
            {renderInline(block.replace(/\n/g, ' '))}
          </p>
        );
      })}
    </div>
  );
}
