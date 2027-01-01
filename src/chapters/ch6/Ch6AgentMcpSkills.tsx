import {
  ArrowLeft,
  ArrowRight,
  Blueprint,
  GitBranch,
  LockKey,
  ShieldCheck,
  Stack,
  WarningCircle,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { ChapterHeader } from '../../components/common/ChapterHeader';
import { ChapterNotesPanel } from '../../components/common/ChapterNotesPanel';
import { ColabGuideCard } from '../../components/common/ColabGuideCard';
import { CompareViewport } from '../../components/common/CompareViewport';
import { FlowDiagram } from '../../components/common/FlowDiagram';
import { CHAPTER_MAP } from '../../config/curriculum';
import type { FlowEdge, FlowNode } from '../../types/flow';
import { AgentSkillBlueprintLab } from './AgentSkillBlueprintLab';
import { AGENT_ROLES, DISCLOSURE_TIERS, SINGLE_VS_MULTI_MATRIX } from './ch6Presets';

const DISCLOSURE_NODES: FlowNode[] = [
  {
    id: 'tier1',
    label: 'Tier 1: Metadata',
    sublabel: '~50–100 Tokens（常駐）',
    x: 28,
    y: 42,
    width: 224,
    height: 68,
    tone: 'info',
  },
  {
    id: 'tier2',
    label: 'Tier 2: Instructions',
    sublabel: '~500–2k Tokens（觸發載入）',
    x: 328,
    y: 42,
    width: 224,
    height: 68,
    tone: 'thinking',
  },
  {
    id: 'tier3',
    label: 'Tier 3: Scripts / Refs',
    sublabel: '按需讀取與執行（0 預載）',
    x: 628,
    y: 42,
    width: 224,
    height: 68,
    tone: 'accent',
  },
];

const DISCLOSURE_EDGES: FlowEdge[] = [
  { id: 'd1', from: 'tier1', to: 'tier2', label: '命中觸發' },
  { id: 'd2', from: 'tier2', to: 'tier3', label: '步驟需要', dashed: true },
];

export function Ch6AgentMcpSkills({ onNavigate }: { onNavigate: (hash: string) => void }) {
  const chapter = CHAPTER_MAP.ch6;
  const [selectedTierId, setSelectedTierId] = useState<string>('tier1');
  const activeTier =
    DISCLOSURE_TIERS.find((t) => t.id === selectedTierId) ?? DISCLOSURE_TIERS[0];

  return (
    <div className="space-y-8">
      <ChapterHeader chapter={chapter} />

      {/* Section 1: Single Workflow vs Multi-Agent */}
      <section
        id="ch6-multi-agent"
        className="scroll-mt-24 space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <GitBranch size={20} weight="duotone" className="text-info" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-wider text-info uppercase">
              UNIT 01
            </span>
          </div>
          <h2 className="font-mono text-xl font-bold text-fg">
            單一模型工作流 vs. 多代理分工（Multi-Agent）
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            多代理系統不是預設解方。只要任務步驟明確、沒有高風險寫入或需要不同權限邊界，
            <strong className="text-fg">單一模型搭配結構化輸出與固定工作流</strong>通常更便宜、延遲更低、也更容易除錯。
          </p>
        </div>

        {/* Pragmatic callout */}
        <div className="flex items-start gap-3 rounded-xl border border-accent/35 bg-accent/10 p-4 text-xs leading-relaxed text-fg">
          <ShieldCheck
            size={18}
            weight="fill"
            className="mt-0.5 shrink-0 text-accent"
            aria-hidden="true"
          />
          <div>
            <strong className="font-mono text-accent">實務優先法則：</strong>
            先用「單一呼叫 + Pydantic Schema + 明確 Prompt」跑通基準線；只有當你必須隔離
            <strong className="text-fg">唯讀查證／檔案寫入／獨立審查</strong>的權限，或需要動態規劃多步驟工具呼叫時，才升級成多代理分工，並強制綁定{' '}
            <code className="rounded bg-bg/70 px-1.5 py-0.5 text-accent">max_retries</code> 終止上限。
          </div>
        </div>

        {/* Decision matrix table */}
        <div className="overflow-x-auto custom-scroll rounded-xl border border-border">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/70 font-mono text-fg">
                <th className="px-4 py-3 font-semibold">評估維度</th>
                <th className="px-4 py-3 font-semibold text-accent">單一工作流（較簡單・較省錢）</th>
                <th className="px-4 py-3 font-semibold text-thinking">多代理分工（Multi-Agent）</th>
                <th className="px-4 py-3 font-semibold text-info">選型建議</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 bg-surface/60">
              {SINGLE_VS_MULTI_MATRIX.map((row) => (
                <tr key={row.dimension} className="align-top">
                  <td className="px-4 py-3 font-mono font-semibold text-fg">{row.dimension}</td>
                  <td className="px-4 py-3 leading-relaxed text-fg-muted">{row.single}</td>
                  <td className="px-4 py-3 leading-relaxed text-fg-muted">{row.multi}</td>
                  <td className="px-4 py-3 leading-relaxed text-fg">{row.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 4 Role handover contract cards */}
        <div className="space-y-2.5 pt-1">
          <h3 className="font-mono text-sm font-bold text-fg">
            四大常見角色與交接契約（Handover Contract）
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {AGENT_ROLES.map((role) => (
              <article
                key={role.id}
                className="flex flex-col rounded-xl border border-border bg-surface/75 p-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-fg">{role.enLabel}</span>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-thinking">
                    {role.id}
                  </code>
                </div>
                <p className="mt-2 leading-relaxed text-fg-muted">{role.description}</p>
                <dl className="mt-3 space-y-1.5 border-t border-border/70 pt-2.5">
                  <div>
                    <dt className="font-mono text-[10px] font-semibold text-info">輸入契約</dt>
                    <dd className="text-fg-muted">{role.inputContract}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold text-accent">輸出契約</dt>
                    <dd className="text-fg-muted">{role.outputContract}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] font-semibold text-warning">何時啟用</dt>
                    <dd className="text-fg">{role.whenNeeded}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: MCP Security Boundary & SKILL.md Progressive Disclosure */}
      <section
        id="ch6-mcp-skills"
        className="scroll-mt-24 space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <LockKey size={20} weight="duotone" className="text-thinking" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-wider text-thinking uppercase">
              UNIT 02
            </span>
          </div>
          <h2 className="font-mono text-xl font-bold text-fg">
            MCP 最小權限邊界與 SKILL.md 漸進式揭露
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            Model Context Protocol（MCP）把外部工具包裝成標準化、可限縮權限的介面；搭配{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 text-fg">SKILL.md</code>{' '}
            的<strong className="text-fg">漸進式揭露（Progressive Disclosure）</strong>，即可告別數萬字互相打架的巨無霸系統提示詞。
          </p>
        </div>

        <CompareViewport
          left={{
            title: '反模式：巨型 Mega-Prompt + 無限權限 Shell',
            badge: 'HIGH RISK',
            tone: 'danger',
            content: (
              <ul className="space-y-2 text-xs leading-relaxed text-fg-muted">
                <li className="flex items-start gap-2">
                  <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
                  <span>所有專案規範、部署教學、API 文件全量塞進 System Prompt，每輪對話白白燒掉大量 Token。</span>
                </li>
                <li className="flex items-start gap-2">
                  <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
                  <span>多個任務指令混雜在同一份提示詞，模型容易「忽略護欄」或混淆輸出格式。</span>
                </li>
                <li className="flex items-start gap-2">
                  <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
                  <span>直接授予萬用 Shell 或正式 DB 寫入權限，一次幻覺就可能造成不可逆破壞。</span>
                </li>
              </ul>
            ),
          }}
          right={{
            title: '最佳實務：MCP 最小權限 + 模組化 SKILL.md',
            badge: 'LEAST PRIVILEGE',
            tone: 'success',
            content: (
              <ul className="space-y-2 text-xs leading-relaxed text-fg-muted">
                <li className="flex items-start gap-2">
                  <ShieldCheck size={15} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>依工具性質明確分級（READ / WRITE / SAFE EXEC / HIGH RISK），只給該角色必要的最小能力。</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck size={15} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>高風險動作統一收束到 MCP 邊界並強制經過人工審批閘道（Human-in-the-loop）。</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck size={15} weight="fill" className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                  <span>技能包採漸進式揭露：常駐只有精簡摘要，命中任務才展開步驟與按需參考腳本。</span>
                </li>
              </ul>
            ),
          }}
        />

        {/* Progressive Disclosure 3-tier diagram */}
        <div className="space-y-4 rounded-xl border border-border bg-surface/60 p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Stack size={18} weight="duotone" className="text-info" aria-hidden="true" />
              <h3 className="font-mono text-sm font-bold text-fg">
                SKILL.md 漸進式揭露三層載入架構（Progressive Disclosure）
              </h3>
            </div>
            <span className="font-mono text-[11px] text-fg-muted">
              點選節點檢視載入時機與 Token 預算
            </span>
          </div>

          <FlowDiagram
            nodes={DISCLOSURE_NODES}
            edges={DISCLOSURE_EDGES}
            activeNodeIds={[selectedTierId]}
            activeEdgeIds={
              selectedTierId === 'tier3'
                ? ['d1', 'd2']
                : selectedTierId === 'tier2'
                  ? ['d1']
                  : []
            }
            selectedNodeId={selectedTierId}
            onNodeClick={(nodeId) => setSelectedTierId(nodeId)}
            viewBoxWidth={880}
            viewBoxHeight={150}
            title="SKILL.md 三層漸進式揭露載入圖"
            caption={`目前檢視：${activeTier.tier} ${activeTier.title} — ${activeTier.loadTiming}`}
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {DISCLOSURE_TIERS.map((tier) => {
              const isSelected = tier.id === selectedTierId;
              return (
                <button
                  key={tier.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedTierId(tier.id)}
                  className={`flex flex-col rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-info bg-info/10'
                      : 'border-border bg-card hover:border-info/45'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-info">{tier.tier}</span>
                    <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
                      {tier.tokens}
                    </span>
                  </div>
                  <h4 className="mt-2 font-mono text-xs font-bold text-fg">{tier.title}</h4>
                  <p className="mt-1 text-[11px] font-medium text-accent">{tier.loadTiming}</p>
                  <p className="mt-2 text-xs leading-relaxed text-fg-muted">{tier.purpose}</p>
                  <code className="mt-2 block rounded bg-bg/70 px-2 py-1 text-[10px] text-fg-muted">
                    {tier.files}
                  </code>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Interactive Blueprint Lab */}
      <section id="ch6-blueprint-lab" className="scroll-mt-24 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Blueprint size={20} weight="duotone" className="text-accent" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold tracking-wider text-accent uppercase">
              UNIT 03 ・ INTERACTIVE LAB
            </span>
          </div>
          <h2 className="font-mono text-xl font-bold text-fg">
            互動實驗 6：瀏覽器無痛工作流與 Skill 藍圖沙盒
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-fg-muted">
            自由組裝 Agent 角色、MCP 工具權限與護欄條件，實測架構缺陷掃描器如何抓出死迴圈、過度授權與 Context 膨脹，並即時匯出標準{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 text-fg">SKILL.md</code>。
          </p>
        </div>

        <AgentSkillBlueprintLab />

        <ColabGuideCard
          title="SKILL.md 漸進式揭露設計檢核表（上線前必看）"
          description="本章無須本機安裝 CLI 或寫入磁碟，你可以直接在 Google AI Studio 貼上產出的 SKILL.md 搭配真實 PR diff 進行乾跑驗證。"
          showAiStudioLink
          steps={[
            '確認 YAML Frontmatter 的 name 與 description 足夠精準，能讓模型在 Tier 1 正確判斷是否觸發。',
            '把跨任務共用的確定性檢查抽成 scripts/ 腳本，把長篇參考表移到 references/，保持 SKILL.md 正文精簡。',
            '清點所有掛載的 MCP 工具，將 WRITE / EXEC 與 READ 權限拆分；任何高風險工具都必須綁定人工審批閘道。',
            '為所有含 Reviewer / 迭代迴圈的流程設定硬性重試上限（例如 max_retries_2）與人工升級出口。',
          ]}
        />
      </section>

      {/* Notes */}
      <ChapterNotesPanel chapterId="ch6" chapterLabel="CH 06" />

      {/* Prev / Next navigation */}
      <nav aria-label="章節上下頁導覽" className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('#ch5')}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-fg hover:border-info/50"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>上一章：CH 05 長文本記憶與成本</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('#overview')}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-on-accent hover:opacity-90"
        >
          <span>完成並回到總覽</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
}
