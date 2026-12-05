import { useState } from 'react';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { formatSimilarityPercent } from '../utils/formatters.js';

export default function SourceCitationCard({ source, index }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="overflow-hidden rounded-xl border border-black/10 bg-[#f9f9f9] transition-colors hover:border-black/20 dark:border-white/10 dark:bg-[#2a2a2a] dark:hover:border-white/20">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#666666] dark:text-[#b4b4b4]" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#666666] dark:text-[#b4b4b4]" aria-hidden="true" />
          )}
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#555555] dark:text-[#b4b4b4]" aria-hidden="true" />
          <span className="truncate text-xs font-medium text-[#0d0d0d] dark:text-[#ececec]">
            [{index + 1}] {source.documentName}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 text-[11px] text-[#666666] tabular-nums dark:text-[#b4b4b4]">
          {source.pageNumber != null && (
            <span className="rounded-md bg-white px-2 py-0.5 font-medium ring-1 ring-black/10 dark:bg-[#212121] dark:ring-white/10">
              Page {source.pageNumber}
            </span>
          )}
          <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            {formatSimilarityPercent(source.relevanceScore)} match
          </span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-black/10 bg-white px-4 py-3 text-xs leading-relaxed text-[#333333] dark:border-white/10 dark:bg-[#212121] dark:text-[#d4d4d4]">
          <p className="border-l-2 border-black/20 pl-3 whitespace-pre-wrap dark:border-white/25">
            {source.excerpt}
          </p>
        </div>
      )}
    </div>
  );
}
