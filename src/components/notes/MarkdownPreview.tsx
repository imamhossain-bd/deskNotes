import type { ReactNode } from 'react';

interface MarkdownPreviewProps {
  content: string;
}

function renderInline(line: string): ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s]+)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="rounded bg-slate-800 px-1 py-0.5 font-mono text-xs text-amber-300">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('http://') || part.startsWith('https://')) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-400 underline hover:text-sky-300"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  if (!content.trim()) {
    return <p className="text-xs italic text-slate-500">Nothing to preview yet…</p>;
  }

  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-200">
      {lines.map((line, i) => {
        if (line.startsWith('### ')) {
          return (
            <h4 key={i} className="pt-1 text-sm font-bold text-white">
              {renderInline(line.slice(4))}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={i} className="pt-1 text-base font-bold text-white">
              {renderInline(line.slice(3))}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h2 key={i} className="pt-1 text-lg font-bold text-white">
              {renderInline(line.slice(2))}
            </h2>
          );
        }
        const numberedMatch = line.match(/^(\d+\.)\s(.*)$/);
        if (numberedMatch) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="font-semibold text-amber-400">{numberedMatch[1]}</span>
              <span>{renderInline(numberedMatch[2])}</span>
            </div>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-amber-400">•</span>
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        if (!line.trim()) {
          return <div key={i} className="h-2" />;
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

