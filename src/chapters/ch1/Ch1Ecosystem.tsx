import {
  ArrowLeft,
  ArrowRight,
  Code,
  Funnel,
  RocketLaunch,
  ShieldCheck,
  Table,
} from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { ChapterHeader } from '../../components/common/ChapterHeader';
import { ChapterNotesPanel } from '../../components/common/ChapterNotesPanel';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { ColabGuideCard } from '../../components/common/ColabGuideCard';
import { CHAPTER_MAP } from '../../config/curriculum';
import {
  ECOSYSTEM_TOOLS,
  GRADUATION_CODE_SNIPPET,
  GRADUATION_TRIGGER_RULES,
  TOOL_CATEGORIES,
  WORKFLOW_RELAY_STEPS,
  type EcosystemTool,
  type ToolCategory,
} from './ch1Data';
import { EcosystemDecisionLab } from './EcosystemDecisionLab';

interface Ch1EcosystemProps {
  onNavigate: (hash: string) => void;
}

const CATEGORY_BADGE_CLASSES: Record<EcosystemTool['category'], string> = {
  research: 'border-thinking/35 bg-thinking/10 text-thinking',
  prototype: 'border-info/35 bg-info/10 text-info',
  automation: 'border-accent/35 bg-accent/10 text-accent',
};

export function Ch1Ecosystem({ onNavigate }: Ch1EcosystemProps) {
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory>('all');

  const filteredTools = useMemo(() => {
    if (selectedCategory === 'all') return ECOSYSTEM_TOOLS;
    return ECOSYSTEM_TOOLS.filter((tool) => tool.category === selectedCategory);
  }, [selectedCategory]);

  const categoryCounts = useMemo(() => {
    return {
      all: ECOSYSTEM_TOOLS.length,
      research: ECOSYSTEM_TOOLS.filter((t) => t.category === 'research').length,
      prototype: ECOSYSTEM_TOOLS.filter((t) => t.category === 'prototype').length,
      automation: ECOSYSTEM_TOOLS.filter((t) => t.category === 'automation').length,
    } satisfies Record<ToolCategory, number>;
  }, []);

  return (
    <article className="space-y-10 pb-6">
      <ChapterHeader chapter={CHAPTER_MAP.ch1} />

      {/* Section 1: Positioning Matrix */}
      <section id="ch1-matrix" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Table size={20} weight="duotone" className="text-info" aria-hidden="true" />
              <h2 className="font-mono text-xl font-bold text-fg">
                六大 Gemini 官方工具定位矩陣與避坑點
              </h2>
            </div>
            <p className="max-w-3xl text-sm text-fg-muted">
              多數 AI 專案踩雷不是模型不夠強，而是把對的任務丟錯工具。先用下方分類快速過濾三層分工：無程式研究 → 原型調試 → 系統自動化。
            </p>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div
          role="group"
          aria-label="篩選工具分類"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3"
        >
          <span className="inline-flex items-center gap-1.5 pr-1 font-mono text-xs font-medium text-fg-muted">
            <Funnel size={14} aria-hidden="true" />
            篩選：
          </span>
          {TOOL_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategory(category.id)}
                aria-pressed={isActive}
                title={category.description}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-info bg-info/15 text-info'
                    : 'border-border bg-muted text-fg-muted hover:border-info/45 hover:text-fg'
                }`}
              >
                <span>{category.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    isActive ? 'bg-info/20 text-info' : 'bg-surface text-fg-muted'
                  }`}
                >
                  {categoryCounts[category.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Positioning Table */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="custom-scroll overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/80 font-mono text-[11px] font-semibold text-fg-muted">
                  <th scope="col" className="w-[180px] px-4 py-3">
                    工具／定位層級
                  </th>
                  <th scope="col" className="w-[190px] px-4 py-3">
                    核心定位
                  </th>
                  <th scope="col" className="w-[175px] px-4 py-3">
                    輸入／脈絡邊界
                  </th>
                  <th scope="col" className="w-[130px] px-4 py-3">
                    自動化程度
                  </th>
                  <th scope="col" className="w-[185px] px-4 py-3">
                    隱私與配額備註
                  </th>
                  <th scope="col" className="w-[180px] px-4 py-3">
                    常見避坑點
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredTools.map((tool) => (
                  <tr
                    key={tool.id}
                    className="align-top transition-colors hover:bg-surface/70"
                  >
                    <th scope="row" className="px-4 py-3.5 font-normal">
                      <div className="space-y-1.5">
                        <p className="font-mono text-xs font-bold text-fg">{tool.name}</p>
                        <p className="text-[11px] text-fg-muted">{tool.subtitle}</p>
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            CATEGORY_BADGE_CLASSES[tool.category]
                          }`}
                        >
                          {tool.categoryLabel}
                        </span>
                      </div>
                    </th>
                    <td className="px-4 py-3.5 leading-relaxed text-fg">{tool.positioning}</td>
                    <td className="px-4 py-3.5 leading-relaxed text-fg-muted">
                      {tool.contextBoundary}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="space-y-1.5">
                        <div
                          className="flex items-center gap-1"
                          aria-label={`自動化等級 ${tool.automationScore} / 5`}
                        >
                          {[1, 2, 3, 4, 5].map((level) => (
                            <span
                              key={level}
                              className={`h-2 w-4 rounded-sm ${
                                level <= tool.automationScore ? 'bg-accent' : 'bg-muted'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <p className="font-mono text-[11px] text-fg">{tool.automationLabel}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 leading-relaxed text-fg-muted">
                      {tool.privacyAndQuota}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="rounded-lg border border-danger/25 bg-danger/5 px-2.5 py-2 leading-relaxed text-fg">
                        {tool.pitfalls}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Decision Tree Simulator */}
      <section id="ch1-decision-lab" className="scroll-mt-24">
        <EcosystemDecisionLab />
      </section>

      {/* Section 3: Cloud Relay Workflow Card & SDK Graduation */}
      <section id="ch1-workflow-card" className="scroll-mt-24 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <RocketLaunch size={20} weight="duotone" className="text-thinking" aria-hidden="true" />
            <h2 className="font-mono text-xl font-bold text-fg">
              端到端接力工作流：Deep Research → NotebookLM → AI Studio
            </h2>
          </div>
          <p className="max-w-3xl text-sm text-fg-muted">
            照著這份實戰檢核表完成一次「廣域蒐集 → 精準核實 → 原型調試 → SDK 畢業」的完整循環。
          </p>
        </div>

        <ColabGuideCard
          title="雲端接力引導卡（可勾選追蹤演練進度）"
          description="先在瀏覽器零程式工具驗證需求與資料品質，再於條件成熟時交接至 Google AI Studio 並匯出 google-genai SDK。"
          steps={WORKFLOW_RELAY_STEPS}
          showAiStudioLink
          showNotebookLmLink
        />

        {/* Graduation criteria + SDK code snippet */}
        <div className="rounded-2xl border border-border bg-card p-5 md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code size={19} weight="duotone" className="text-accent" aria-hidden="true" />
              <h3 className="font-mono text-base font-bold text-fg">
                什麼時候該從 AI Studio「畢業」到 google-genai Python SDK？
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/35 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent">
              <ShieldCheck size={13} weight="fill" aria-hidden="true" />
              官方推薦現行 SDK
            </span>
          </div>

          <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {GRADUATION_TRIGGER_RULES.map((rule, idx) => (
              <div
                key={rule.title}
                className="rounded-xl border border-border/80 bg-muted/50 p-3.5"
              >
                <p className="font-mono text-xs font-semibold text-info">
                  0{idx + 1}. {rule.title}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">{rule.detail}</p>
              </div>
            ))}
          </div>

          <CodeSnippetBox
            title="ch1_graduate_to_sdk.py"
            language="python"
            code={GRADUATION_CODE_SNIPPET}
            verifiedSdk
          />
        </div>
      </section>

      {/* Chapter Notes */}
      <ChapterNotesPanel chapterId="ch1" chapterLabel="CH 01" />

      {/* Prev / Next Navigation */}
      <nav
        aria-label="章節前後導覽"
        className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6"
      >
        <button
          type="button"
          onClick={() => onNavigate('#overview')}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:border-info/50 hover:text-info"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>上一頁：學習總覽</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('#ch2')}
          className="inline-flex items-center gap-2 rounded-xl border border-accent bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
        >
          <span>下一章：CH 02 模型參數與思考機制</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </nav>
    </article>
  );
}
