import {
  ArrowRight,
  CheckCircle,
  Key,
  Lightning,
  Notebook,
  ShieldCheck,
  Sparkle,
  TerminalWindow,
} from '@phosphor-icons/react';
import { CHAPTERS } from '../config/curriculum';
import { useAppStore } from '../store/AppStoreContext';
import type { FlowEdge, FlowNode } from '../types/flow';
import { FlowDiagram } from '../components/common/FlowDiagram';
import { ModeBadge } from '../components/common/ModeBadge';

interface OverviewPageProps {
  onNavigate: (hash: string) => void;
}

const ROADMAP_NODES: FlowNode[] = [
  { id: 'ch1', label: 'CH 01', sublabel: '生態系分工', x: 18, y: 40, width: 120, height: 64, tone: 'info' },
  { id: 'ch2', label: 'CH 02', sublabel: '思考與取樣', x: 162, y: 40, width: 120, height: 64, tone: 'thinking' },
  { id: 'ch3', label: 'CH 03', sublabel: '結構化輸出', x: 306, y: 40, width: 120, height: 64, tone: 'info' },
  { id: 'ch4', label: 'CH 04', sublabel: '工具與查證', x: 450, y: 40, width: 120, height: 64, tone: 'accent' },
  { id: 'ch5', label: 'CH 05', sublabel: '快取與成本', x: 594, y: 40, width: 120, height: 64, tone: 'warning' },
  { id: 'ch6', label: 'CH 06', sublabel: 'Agent & MCP', x: 738, y: 40, width: 120, height: 64, tone: 'thinking' },
];

const ROADMAP_EDGES: FlowEdge[] = [
  { id: 'e12', from: 'ch1', to: 'ch2' },
  { id: 'e23', from: 'ch2', to: 'ch3' },
  { id: 'e34', from: 'ch3', to: 'ch4' },
  { id: 'e45', from: 'ch4', to: 'ch5' },
  { id: 'e56', from: 'ch5', to: 'ch6' },
];

export function OverviewPage({ onNavigate }: OverviewPageProps) {
  const { state, runMode, hasApiKey, completedCount, totalChapters, progressPercent } =
    useAppStore();

  const resumeHash =
    state.lastVisitedRoute && state.lastVisitedRoute !== '#overview'
      ? state.lastVisitedRoute
      : '#ch1';
  const hasResumeTarget = resumeHash !== '#ch1' || completedCount > 0;

  const successNodeIds = CHAPTERS.filter((ch) => state.completedChapters[ch.id]).map((ch) => ch.id);
  const activeChapterId = CHAPTERS.find((ch) => !state.completedChapters[ch.id])?.id ?? 'ch6';

  return (
    <div className="space-y-8">
      {/* Hero Dashboard Card */}
      <section className="rounded-2xl border border-border bg-card p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-info/35 bg-info/10 px-3 py-1 font-mono text-xs font-medium text-info">
                <Sparkle size={13} weight="fill" aria-hidden="true" />
                給 Python / AI 開發者的實戰儀表板
              </span>
              <ModeBadge mode={runMode} />
            </div>

            <h1 className="font-mono text-3xl font-bold tracking-tight text-fg md:text-4xl">
              Gemini 生態系與開發實戰
            </h1>
            <p className="text-sm leading-relaxed text-fg-muted md:text-base">
              跳過註冊帳號與基礎對話教學，直接透過「瀏覽器沙盒模擬 × 參數因果視覺化 × Google Colab 實戰筆記本」，
              徹底掌握 <code className="rounded bg-muted px-1.5 py-0.5 text-accent">google-genai</code> SDK、
              思考預算、Schema 強制輸出、工具迴圈、快取損益平衡點與 Agent / MCP / Skills 架構。
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate(resumeHash)}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
              >
                <span>{hasResumeTarget ? '繼續上次進度' : '從 Ch 1 開始'}</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('#ch1')}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-muted px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:border-info/50"
              >
                <span>瀏覽全章節目錄</span>
              </button>
            </div>
          </div>

          {/* Progress Summary Tile */}
          <div className="w-full shrink-0 rounded-2xl border border-border bg-surface p-5 sm:w-72">
            <div className="flex items-center justify-between text-xs text-fg-muted">
              <span className="font-mono uppercase">Overall Progress</span>
              <span className="font-mono text-sm font-bold text-accent">{progressPercent}%</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-bold text-fg">{completedCount}</span>
              <span className="font-mono text-sm text-fg-muted">/ {totalChapters} 章已完成</span>
            </div>
            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-fg-muted">
              <span>Live Mode 金鑰狀態</span>
              <span className={`font-mono font-semibold ${hasApiKey ? 'text-accent' : 'text-fg-muted'}`}>
                {hasApiKey ? 'Session 已載入' : '未設定（Mock）'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Learning Pipeline Map */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-base font-bold text-fg">
            學習路徑拓撲圖（點擊節點直接跳轉）
          </h2>
          <span className="text-xs text-fg-muted">全章節零鎖定 · 支援獨立 Hash 錨點書籤</span>
        </div>
        <FlowDiagram
          nodes={ROADMAP_NODES}
          edges={ROADMAP_EDGES}
          activeNodeIds={[activeChapterId]}
          activeEdgeIds={['e12', 'e23', 'e34', 'e45', 'e56'].slice(
            0,
            Math.min(5, Math.max(1, completedCount))
          )}
          successNodeIds={successNodeIds}
          onNodeClick={(nodeId) => onNavigate(`#${nodeId}`)}
          viewBoxWidth={876}
          viewBoxHeight={144}
          title="六大章節學習路徑圖"
          caption="綠色邊框代表已完成章節，藍色脈衝代表建議的下一站；所有章節皆可自由點擊跳轉。"
        />
      </section>

      {/* 6 Chapter Cards Grid */}
      <section className="space-y-4">
        <h2 className="font-mono text-base font-bold text-fg">六大實戰主題</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {CHAPTERS.map((chapter) => {
            const done = state.completedChapters[chapter.id];
            const hasNote = state.chapterNotes[chapter.id]?.trim().length > 0;

            return (
              <article
                key={chapter.id}
                className={`group flex flex-col rounded-2xl border bg-card p-5 transition-colors hover:border-info/60 ${
                  done ? 'border-accent/45' : 'border-border'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md border border-info/35 bg-info/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-info">
                      {chapter.number}
                    </span>
                    {chapter.supportsLiveMode && (
                      <span className="inline-flex items-center gap-0.5 rounded-md border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                        <Lightning size={11} weight="fill" aria-hidden="true" />
                        Live
                      </span>
                    )}
                    {chapter.notebookFile && (
                      <span className="inline-flex items-center gap-0.5 rounded-md border border-thinking/35 bg-thinking/10 px-1.5 py-0.5 text-[10px] font-medium text-thinking">
                        <Notebook size={11} weight="duotone" aria-hidden="true" />
                        Colab
                      </span>
                    )}
                  </div>

                  {done && (
                    <CheckCircle
                      size={19}
                      weight="fill"
                      className="shrink-0 text-accent"
                      aria-label="已完成"
                    />
                  )}
                </div>

                <h3 className="mt-3 font-mono text-base font-bold text-fg">
                  {chapter.shortTitle}
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-fg-muted">
                  {chapter.summary}
                </p>

                <ul className="mt-3 space-y-1 border-t border-border/70 pt-3">
                  {chapter.units.map((unit) => (
                    <li key={unit.id}>
                      <button
                        type="button"
                        onClick={() => onNavigate(`#${unit.anchor}`)}
                        className="flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-[11px] text-fg-muted transition-colors hover:bg-muted/70 hover:text-info"
                      >
                        <span className="h-1 w-1 shrink-0 rounded-full bg-info/70" aria-hidden="true" />
                        <span className="truncate">{unit.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-between pt-1">
                  <span className="text-[11px] text-fg-muted">
                    約 {chapter.estimatedMinutes} 分鐘{hasNote ? ' · 已有筆記' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(`#${chapter.id}`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-fg transition-colors group-hover:border-info/50 group-hover:text-info"
                  >
                    <span>進入章節</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Guardrails strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: TerminalWindow,
            title: '零本機殘留',
            desc: '所有沙盒皆在瀏覽器記憶體執行，實戰統一跳轉 Colab / AI Studio。',
          },
          {
            icon: ShieldCheck,
            title: 'SDK 現行標準',
            desc: '全站統一採用 google-genai SDK，嚴禁混用已淘汰套件。',
          },
          {
            icon: Key,
            title: '金鑰自動銷毀',
            desc: 'Live Mode 金鑰僅存 sessionStorage，關閉分頁即刻清空。',
          },
          {
            icon: Notebook,
            title: '跨裝置 JSON 同步',
            desc: '一鍵匯出／匯入學習打勾狀態、筆記與模擬器最後參數。',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-start gap-3 rounded-xl border border-border bg-surface/70 p-4"
            >
              <Icon size={20} weight="duotone" className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
              <div>
                <div className="font-mono text-xs font-bold text-fg">{item.title}</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-fg-muted">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
