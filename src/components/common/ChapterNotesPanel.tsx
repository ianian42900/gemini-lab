import { FloppyDisk, NotePencil } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import type { ChapterId } from '../../config/curriculum';
import { useAppStore } from '../../store/AppStoreContext';

interface ChapterNotesPanelProps {
  chapterId: ChapterId;
  chapterLabel: string;
}

export function ChapterNotesPanel({ chapterId, chapterLabel }: ChapterNotesPanelProps) {
  const { state, setChapterNote } = useAppStore();
  const savedNote = state.chapterNotes[chapterId] ?? '';
  const [draft, setDraft] = useState(savedNote);
  const [status, setStatus] = useState<'saved' | 'saving'>('saved');

  // Sync draft when switching chapter or importing JSON state
  useEffect(() => {
    setDraft(savedNote);
    setStatus('saved');
  }, [chapterId, savedNote]);

  // Debounce write to localStorage-backed store
  useEffect(() => {
    if (draft === savedNote) return;
    setStatus('saving');
    const timer = window.setTimeout(() => {
      setChapterNote(chapterId, draft);
      setStatus('saved');
    }, 300);
    return () => window.clearTimeout(timer);
  }, [draft, savedNote, chapterId, setChapterNote]);

  return (
    <section
      aria-label={`${chapterLabel} 隨手筆記`}
      className="rounded-2xl border border-border bg-card p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <NotePencil size={18} weight="duotone" className="text-info" aria-hidden="true" />
          <h2 className="font-mono text-sm font-semibold text-fg">
            {chapterLabel} 隨手筆記
          </h2>
        </div>

        <div className="flex items-center gap-3 text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1">
            <FloppyDisk size={13} className="text-accent" aria-hidden="true" />
            {status === 'saving' ? '儲存中…' : '已自動儲存至 localStorage'}
          </span>
          <span className="font-mono">{draft.length} 字</span>
        </div>
      </div>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={4}
        placeholder="記下參數實驗觀察、團隊踩雷點或想帶到 Colab 實測的問題（可用頂部「匯出／匯入進度」跨裝置同步）…"
        className="w-full resize-y rounded-xl border border-border bg-muted/70 px-3.5 py-2.5 text-sm leading-relaxed text-fg placeholder:text-fg-muted/70 focus:border-info focus:outline-none"
      />
    </section>
  );
}
