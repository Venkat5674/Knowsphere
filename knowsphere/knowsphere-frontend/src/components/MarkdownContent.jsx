import { isValidElement, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy, ExternalLink } from 'lucide-react';

function normalizeMarkdown(raw) {
  if (!raw || typeof raw !== 'string') {
    return '';
  }

  const segments = raw.split(/(```[\s\S]*?```)/g);
  return segments
    .map((segment, idx) => {
      if (idx % 2 === 1) {
        return segment;
      }
      return segment
        .replace(/\r\n/g, '\n')
        .replace(/^[ \t]*[•▪◦]\s+/gm, '- ')
        .replace(/([^\n])\n(#{1,4}\s+)/g, '$1\n\n$2')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    })
    .join('\n');
}

function PreCodeBlock({ children }) {
  const [copied, setCopied] = useState(false);

  let className = '';
  let codeContent = children;

  if (isValidElement(children)) {
    className = children.props?.className || '';
    codeContent = children.props?.children ?? '';
  }

  const codeText = String(codeContent).replace(/\n$/, '');
  const languageMatch = /language-([\w-]+)/.exec(className);
  const language = languageMatch ? languageMatch[1] : 'code';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-black/10 bg-[#0d0d0d] dark:border-white/10">
      <div className="flex items-center justify-between bg-[#2f2f2f] px-4 py-2 text-xs text-[#b4b4b4]">
        <span className="font-mono text-[11px] lowercase">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium text-[#d4d4d4] transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#ececec]">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

const MARKDOWN_COMPONENTS = {
  h1: ({ children }) => (
    <h2 className="mt-6 text-lg font-semibold tracking-tight text-[#0d0d0d] first:mt-0 dark:text-white">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h3 className="mt-5 text-base font-semibold tracking-tight text-[#0d0d0d] first:mt-0 dark:text-white">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mt-4 text-[15px] font-semibold text-[#0d0d0d] first:mt-0 dark:text-white">
      {children}
    </h4>
  ),
  h4: ({ children }) => (
    <h5 className="mt-3 text-sm font-semibold text-[#333333] first:mt-0 dark:text-[#d4d4d4]">
      {children}
    </h5>
  ),
  p: ({ children }) => <p className="leading-7">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-[#0d0d0d] dark:text-white">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => <ul className="my-2.5 list-disc space-y-1.5 pl-6">{children}</ul>,
  ol: ({ children }) => (
    <ol className="my-2.5 list-decimal space-y-1.5 pl-6 marker:font-medium">{children}</ol>
  ),
  li: ({ children }) => <li className="pl-1 leading-7">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-3.5 border-l-2 border-black/25 pl-4 text-[#4a4a4a] dark:border-white/30 dark:text-[#b4b4b4]">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-5 border-black/10 dark:border-white/10" />,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-medium text-[#0d0d0d] underline decoration-black/30 underline-offset-3 hover:decoration-black dark:text-white dark:decoration-white/40 dark:hover:decoration-white"
    >
      <span>{children}</span>
      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
    </a>
  ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-xl border border-black/10 dark:border-white/10">
      <table className="min-w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-black/10 bg-[#f9f9f9] text-xs font-semibold text-[#555555] dark:border-white/10 dark:bg-[#2f2f2f] dark:text-[#d4d4d4]">
      {children}
    </thead>
  ),
  tbody: ({ children }) => (
    <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">{children}</tbody>
  ),
  tr: ({ children }) => (
    <tr className="transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">{children}</tr>
  ),
  th: ({ children }) => <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">{children}</th>,
  td: ({ children }) => <td className="px-3.5 py-2.5 align-top">{children}</td>,
  pre: ({ children }) => <PreCodeBlock>{children}</PreCodeBlock>,
  code: ({ children, ...props }) => (
    <code
      className="rounded-md bg-[#ececec] px-1.5 py-0.5 font-mono text-[0.85em] text-[#0d0d0d] dark:bg-[#2f2f2f] dark:text-[#ececec]"
      {...props}
    >
      {children}
    </code>
  ),
};

const REMARK_PLUGINS = [remarkGfm];

export default function MarkdownContent({ content }) {
  const normalized = useMemo(() => normalizeMarkdown(content), [content]);

  return (
    <div className="prose-knowsphere space-y-3.5 break-words text-[15px] leading-7 text-[#0d0d0d] dark:text-[#ececec]">
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={MARKDOWN_COMPONENTS}>
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
