import { ArrowSquareOut, CheckCircle, Circle, CloudArrowUp, Notebook } from '@phosphor-icons/react';
import { useState } from 'react';
import { getColabUrl, SITE_CONFIG } from '../../config/site';

interface ColabGuideCardProps {
  title: string;
  description: string;
  notebookFile?: string;
  steps: string[];
  showAiStudioLink?: boolean;
  showNotebookLmLink?: boolean;
}

export function ColabGuideCard({
  title,
  description,
  notebookFile,
  steps,
  showAiStudioLink = false,
  showNotebookLmLink = false,
}: ColabGuideCardProps) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const doneCount = steps.filter((_, idx) => checked[idx]).length;

  const toggleStep = (idx: number) => {
    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <section className="rounded-2xl border border-thinking/35 bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <CloudArrowUp size={20} weight="duotone" className="text-thinking" aria-hidden="true" />
            <h3 className="font-mono text-base font-bold text-fg">{title}</h3>
          </div>
          <p className="max-w-2xl text-xs leading-relaxed text-fg-muted">{description}</p>
        </div>

        <span className="rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-xs text-fg-muted">
          步驟進度 {doneCount}/{steps.length}
        </span>
      </div>

      <ul className="mt-4 space-y-2">
        {steps.map((step, idx) => {
          const isDone = Boolean(checked[idx]);
          return (
            <li key={idx}>
              <button
                type="button"
                onClick={() => toggleStep(idx)}
                aria-pressed={isDone}
                className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-colors ${
                  isDone
                    ? 'border-accent/40 bg-accent/10 text-fg'
                    : 'border-border/80 bg-muted/40 text-fg hover:border-thinking/45'
                }`}
              >
                {isDone ? (
                  <CheckCircle
                    size={16}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    size={16}
                    className="mt-0.5 shrink-0 text-fg-muted"
                    aria-hidden="true"
                  />
                )}
                <span className={isDone ? 'line-through opacity-80' : undefined}>
                  <span className="mr-1.5 font-mono font-semibold text-thinking">
                    Step {idx + 1}.
                  </span>
                  {step}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-border/70 pt-4">
        {notebookFile && (
          <a
            href={getColabUrl(notebookFile)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/15 px-3.5 py-2 text-xs font-semibold text-warning transition-colors hover:bg-warning/25"
          >
            <Notebook size={15} weight="duotone" aria-hidden="true" />
            <span>Open in Colab（{notebookFile}）</span>
            <ArrowSquareOut size={14} aria-hidden="true" />
          </a>
        )}
        {showAiStudioLink && (
          <a
            href={SITE_CONFIG.aiStudioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-info/40 bg-info/10 px-3 py-2 text-xs font-medium text-info transition-colors hover:bg-info/20"
          >
            <span>開啟 Google AI Studio</span>
            <ArrowSquareOut size={13} aria-hidden="true" />
          </a>
        )}
        {showNotebookLmLink && (
          <a
            href={SITE_CONFIG.notebookLmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-fg transition-colors hover:border-thinking/50"
          >
            <span>開啟 NotebookLM</span>
            <ArrowSquareOut size={13} aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
