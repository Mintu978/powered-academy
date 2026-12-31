import React from 'react';

/** Lightweight safe markdown renderer for Gemini Study Assistant messages */
export function MarkdownLite({ content }: { content: string }) {
  const lines = content.split('\n');

  const formatInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-semibold text-slate-900">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={i} className="rounded bg-[#FFF3E6] px-1.5 py-0.5 font-mono text-[11px] text-[#B45309]">
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={i} className="italic text-slate-700">{part.slice(1, -1)}</em>;
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-700">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('### ')) {
          return <h4 key={i} className="font-display text-[13px] font-bold text-[#D4731A] pt-1">{formatInline(trimmed.slice(4))}</h4>;
        }
        if (trimmed.startsWith('## ')) {
          return <h3 key={i} className="font-display text-sm font-bold text-slate-900 pt-1">{formatInline(trimmed.slice(3))}</h3>;
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote key={i} className="border-l-2 border-[#E6842A] bg-[#FFF7ED] pl-3 py-1.5 text-xs text-slate-700 rounded-r">
              {formatInline(trimmed.slice(2))}
            </blockquote>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-[#E6842A] font-bold">•</span>
              <span className="flex-1">{formatInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s(.*)$/);
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="font-semibold text-[#E6842A] shrink-0">{match?.[1]}</span>
              <span className="flex-1">{formatInline(match?.[2] || '')}</span>
            </div>
          );
        }
        return <p key={i}>{formatInline(trimmed)}</p>;
      })}
    </div>
  );
}
