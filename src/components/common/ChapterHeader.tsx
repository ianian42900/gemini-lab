import { CheckCircle, Circle, Clock, Lightning, Notebook } from '@phosphor-icons/react';
import type { ChapterMeta } from '../../config/curriculum';
import { useAppStore } from '../../store/AppStoreContext';

interface ChapterHeaderProps {
  chapter: ChapterMeta;
}

export function ChapterHeader({ chapter }: ChapterHeaderProps) {
  const { state, toggleChapterComplete } = useAppStore();
  const isCompleted = state.completedChapters[chapter.id];

  return (
    <header className="rounded-2xl border border-border bg-card p-6 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-info/35 bg-info/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-info">
              {chapter.number}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-xs text-fg-muted">
              <Clock size={13} aria-hidden="true" />
              約 {chapter.estimatedMinutes} 分鐘
            </span>
            {chapter.supportsLiveMode ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-accent/35 bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                <Lightning size={13} weight="fill" aria-hidden="true" />
                支援 Mock / Live 實測
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-xs text-fg-muted">
                瀏覽器沙盒模擬
              </span>
            )}
            {chapter.notebookFile && (
              <span className="inline-flex items-center gap-1 rounded-md border border-thinking/35 bg-thinking/10 px-2 py-0.5 text-xs font-medium text-thinking">
                <Notebook size={13} weight="duotone" aria-hidden="true" />
                附 Colab 筆記本
              </span>
            )}
          </div>

          <h1 className="font-mono text-2xl font-bold tracking-tight text-fg md:text-3xl">
            {chapter.title}
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted md:text-base">
            {chapter.summary}
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggleChapterComplete(chapter.id)}
          aria-pressed={isCompleted}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
            isCompleted
              ? 'border-accent bg-accent text-on-accent hover:opacity-90'
              : 'border-border bg-muted text-fg hover:border-accent/60 hover:text-accent'
          }`}
        >
          {isCompleted ? (
            <CheckCircle size={18} weight="fill" aria-hidden="true" />
          ) : (
            <Circle size={18} aria-hidden="true" />
          )}
          <span>{isCompleted ? '已完成本章' : '標記本章完成'}</span>
        </button>
      </div>

      <div className="mt-5 border-t border-border/80 pt-4">
        <h2 className="mb-2.5 font-mono text-xs font-semibold tracking-wider text-fg-muted uppercase">
          本章核心目標
        </h2>
        <ul className="grid gap-2 md:grid-cols-3">
          {chapter.learningGoals.map((goal, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/60 px-3 py-2 text-xs leading-relaxed text-fg"
            >
              <span className="mt-0.5 font-mono text-[11px] font-semibold text-accent">
                0{idx + 1}
              </span>
              <span>{goal}</span>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
