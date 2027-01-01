import { Check, Copy, ShieldCheck } from '@phosphor-icons/react';
import { useState } from 'react';

interface CodeSnippetBoxProps {
  code: string;
  title?: string;
  language?: string;
  verifiedSdk?: boolean;
  showLineNumbers?: boolean;
  className?: string;
}

export function CodeSnippetBox({
  code,
  title = 'example.py',
  language = 'python',
  verifiedSdk = true,
  showLineNumbers = true,
  className = '',
}: CodeSnippetBoxProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.trimEnd().split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code.trimEnd());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback for non-secure contexts
      const textarea = document.createElement('textarea');
      textarea.value = code.trimEnd();
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className={`overflow-hidden rounded-xl border border-border bg-bg/90 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/70 px-3.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-xs font-medium text-fg">{title}</span>
          <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-fg-muted uppercase">
            {language}
          </span>
          {verifiedSdk && (
            <span className="hidden items-center gap-1 rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent sm:inline-flex">
              <ShieldCheck size={12} weight="fill" aria-hidden="true" />
              google-genai 現行語法
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={`複製程式碼：${title}`}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
            copied
              ? 'border-accent/50 bg-accent/15 text-accent'
              : 'border-border bg-surface text-fg-muted hover:border-info/50 hover:text-fg'
          }`}
        >
          {copied ? (
            <>
              <Check size={13} weight="bold" aria-hidden="true" />
              <span>已複製</span>
            </>
          ) : (
            <>
              <Copy size={13} aria-hidden="true" />
              <span>複製</span>
            </>
          )}
        </button>
      </div>

      <pre className="custom-scroll overflow-x-auto p-4 font-mono text-xs leading-6 text-fg">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="table-row">
              {showLineNumbers && (
                <span className="table-cell select-none pr-4 text-right text-fg-muted/50">
                  {idx + 1}
                </span>
              )}
              <span className="table-cell whitespace-pre">{line || ' '}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
