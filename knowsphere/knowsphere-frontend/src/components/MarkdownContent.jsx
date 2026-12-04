import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

function CodeBlock({ inline, className, children, ...props }) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children).replace(/\n$/, '');

  if (inline) {
    return (
      <code
        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-900 dark:bg-slate-800 dark:text-slate-100"
        {...props}
      >
        {children}
      </code>
    );
  }

  const language = (className || '').replace('language-', '') || 'text';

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
    <div className="my-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-950 dark:border-slate-800">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-xs text-slate-400">
        <span className="font-mono">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-xs text-slate-300 transition-colors hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-slate-100">
        <code {...props}>{children}</code>
      </pre>
    </div>
  );
}

export default function MarkdownContent({ content }) {
  return (
    <div className="prose-knowsphere space-y-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => <h3 className="text-base font-semibold text-slate-900 dark:text-white">{children}</h3>,
          h2: ({ children }) => <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{children}</h4>,
          h3: ({ children }) => <h5 className="text-sm font-semibold text-slate-900 dark:text-white">{children}</h5>,
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          ul: ({ children }) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
          blockquote: ({ children }) => (
            <blockquote className="rounded-lg bg-slate-50 px-4 py-2.5 text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              {children}
            </blockquote>
          ),
          code: CodeBlock,
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
