import { useState } from 'react';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { formatSimilarityPercent } from '../utils/formatters.js';

export default function SourceCitationCard({ source, index }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/70">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-100/70 dark:hover:bg-slate-800/70"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          )}
          <FileText className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <span className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
            [{index + 1}] {source.documentName}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {source.pageNumber != null && <span>Page {source.pageNumber}</span>}
          {source.pageNumber != null && <span aria-hidden="true">·</span>}
          <span>{formatSimilarityPercent(source.relevanceScore)} match</span>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 px-4 py-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <p className="whitespace-pre-wrap">{source.excerpt}</p>
        </div>
      )}
    </div>
  );
}
