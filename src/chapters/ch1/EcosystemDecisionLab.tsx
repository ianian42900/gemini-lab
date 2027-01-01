import {
  BookOpenText,
  CheckCircle,
  Compass,
  FilePdf,
  GitDiff,
  Info,
  Newspaper,
  Scales,
  SlidersHorizontal,
  VideoCamera,
  WarningCircle,
  XCircle,
} from '@phosphor-icons/react';
import { useMemo, useState, type ComponentType } from 'react';
import { CompareViewport } from '../../components/common/CompareViewport';
import { FlowDiagram } from '../../components/common/FlowDiagram';
import { useAppStore } from '../../store/AppStoreContext';
import {
  BASE_ECOSYSTEM_EDGES,
  DECISION_SCENARIOS,
  ECOSYSTEM_FLOW_NODES,
  ECOSYSTEM_TOOL_MAP,
  type DecisionScenario,
  type EcosystemToolId,
} from './ch1Data';

const SCENARIO_ICONS: Record<
  DecisionScenario['iconKey'],
  ComponentType<{ size?: number; weight?: 'duotone' | 'regular' | 'fill'; className?: string; 'aria-hidden'?: boolean }>
> = {
  pdf: FilePdf,
  news: Newspaper,
  refactor: GitDiff,
  prototype: SlidersHorizontal,
  research: Scales,
  sop: BookOpenText,
  video: VideoCamera,
};

export function EcosystemDecisionLab() {
  const { state, updateLabConfig } = useAppStore();
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const activeScenario = useMemo(() => {
    const found = DECISION_SCENARIOS.find((s) => s.id === state.labConfigs.ch1ScenarioId);
    return found ?? DECISION_SCENARIOS[0];
  }, [state.labConfigs.ch1ScenarioId]);

  const handleSelectScenario = (id: string) => {
    updateLabConfig('ch1ScenarioId', id);
    setSelectedNodeId(null);
  };

  // Combine subtle backbone edges with scenario-specific optimal and pitfall edges
  const mergedEdges = useMemo(() => {
    const scenarioPairs = new Set<string>();
    for (const edge of [...activeScenario.activeEdges, ...activeScenario.pitfallEdges]) {
      scenarioPairs.add(`${edge.from}->${edge.to}`);
      scenarioPairs.add(`${edge.to}->${edge.from}`);
    }
    const backbone = BASE_ECOSYSTEM_EDGES.filter(
      (e) => !scenarioPairs.has(`${e.from}->${e.to}`)
    );
    return [...backbone, ...activeScenario.activeEdges, ...activeScenario.pitfallEdges];
  }, [activeScenario]);

  const activeEdgeIds = useMemo(
    () => activeScenario.activeEdges.map((e) => e.id),
    [activeScenario]
  );
  const errorEdgeIds = useMemo(
    () => activeScenario.pitfallEdges.map((e) => e.id),
    [activeScenario]
  );

  const inspectedTool = selectedNodeId
    ? ECOSYSTEM_TOOL_MAP[selectedNodeId as EcosystemToolId] ?? null
    : null;

  const getNodeRoleBadge = (toolId: EcosystemToolId) => {
    if (activeScenario.successNodeIds.includes(toolId)) {
      return { label: '本情境最終主力', className: 'border-accent/40 bg-accent/15 text-accent' };
    }
    if (activeScenario.activeNodeIds.includes(toolId)) {
      return { label: '本情境前置接力', className: 'border-info/40 bg-info/15 text-info' };
    }
    if (activeScenario.pitfallNodeId === toolId) {
      return { label: '常見踩雷選法', className: 'border-danger/40 bg-danger/15 text-danger' };
    }
    return { label: '本情境非主力', className: 'border-border bg-muted text-fg-muted' };
  };

  return (
    <div className="space-y-5">
      {/* Header & intro */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Compass size={20} weight="duotone" className="text-info" aria-hidden="true" />
            <h2 className="font-mono text-xl font-bold text-fg">
              互動實驗 1：生態系決策樹模擬器
            </h2>
          </div>
          <p className="max-w-3xl text-sm text-fg-muted">
            點選以下 7 個真實工程情境，觀察最佳工具接力路線與常見踩雷選法如何在六大工具之間分化（選擇結果會自動保存）。
          </p>
        </div>

        <span className="rounded-full border border-border bg-muted px-3 py-1 font-mono text-xs text-fg-muted">
          已選擇：{activeScenario.shortTag}
        </span>
      </div>

      {/* Scenario picker */}
      <div
        role="group"
        aria-label="選擇工程情境"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {DECISION_SCENARIOS.map((scenario) => {
          const isActive = scenario.id === activeScenario.id;
          const Icon = SCENARIO_ICONS[scenario.iconKey];
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => handleSelectScenario(scenario.id)}
              aria-pressed={isActive}
              className={`flex h-full flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                isActive
                  ? 'border-info bg-info/10 text-fg glow-info'
                  : 'border-border bg-card text-fg hover:border-info/50 hover:bg-surface'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                    isActive
                      ? 'border-info/40 bg-info/20 text-info'
                      : 'border-border bg-muted text-fg-muted'
                  }`}
                >
                  <Icon size={17} weight="duotone" aria-hidden={true} />
                </span>
                <span className="truncate rounded-md border border-border/80 bg-muted px-2 py-0.5 font-mono text-[10px] text-fg-muted">
                  {scenario.shortTag.split(' · ')[0]}
                </span>
              </div>
              <div className="space-y-1">
                <p className="text-xs leading-snug font-semibold text-fg">{scenario.title}</p>
                <p className="line-clamp-2 text-[11px] leading-relaxed text-fg-muted">
                  {scenario.shortTag}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected scenario brief */}
      <div className="rounded-xl border border-border bg-card p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="font-mono text-sm font-bold text-fg">{activeScenario.title}</h3>
            <p className="max-w-3xl text-xs leading-relaxed text-fg-muted">
              {activeScenario.problemSummary}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeScenario.constraints.map((constraint) => (
              <span
                key={constraint}
                className="rounded-md border border-warning/35 bg-warning/10 px-2 py-0.5 font-mono text-[11px] text-warning"
              >
                {constraint}
              </span>
            ))}
          </div>
        </div>

        {/* Diagram legend */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/70 pt-3 text-xs text-fg-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-info" aria-hidden="true" />
            前置接力節點／最佳路徑
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
            最終主力工具
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden="true" />
            常見踩雷選法
          </span>
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-fg-muted">
            <Info size={13} aria-hidden="true" />
            點擊任一節點可檢視該工具定位
          </span>
        </div>

        {/* Flow diagram */}
        <div className="mt-3">
          <FlowDiagram
            nodes={ECOSYSTEM_FLOW_NODES}
            edges={mergedEdges}
            activeNodeIds={activeScenario.activeNodeIds}
            activeEdgeIds={activeEdgeIds}
            successNodeIds={activeScenario.successNodeIds}
            errorNodeIds={[activeScenario.pitfallNodeId]}
            errorEdgeIds={errorEdgeIds}
            selectedNodeId={selectedNodeId}
            onNodeClick={(nodeId) =>
              setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId))
            }
            viewBoxWidth={900}
            viewBoxHeight={248}
            title={`Gemini 生態系決策路徑圖：${activeScenario.title}`}
            caption={
              activeScenario.optimalPathIds.length > 1
                ? `最佳接力路線：${activeScenario.optimalPathIds
                    .map((id) => ECOSYSTEM_TOOL_MAP[id].name)
                    .join(' → ')} ｜ 常見踩雷：${
                    ECOSYSTEM_TOOL_MAP[activeScenario.pitfallNodeId].name
                  }`
                : `最佳主力工具：${activeScenario.optimalPathIds
                    .map((id) => ECOSYSTEM_TOOL_MAP[id].name)
                    .join(' → ')} ｜ 常見踩雷：${
                    ECOSYSTEM_TOOL_MAP[activeScenario.pitfallNodeId].name
                  }`
            }
          />
        </div>

        {/* Clicked node quick inspector */}
        {inspectedTool && (
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-info/35 bg-info/5 p-3.5 text-xs">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-fg">{inspectedTool.name}</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                    getNodeRoleBadge(inspectedTool.id).className
                  }`}
                >
                  {getNodeRoleBadge(inspectedTool.id).label}
                </span>
              </div>
              <p className="leading-relaxed text-fg-muted">{inspectedTool.positioning}</p>
              <p className="leading-relaxed text-warning">
                <span className="font-semibold">避坑提醒：</span>
                {inspectedTool.pitfalls}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              aria-label="關閉節點資訊"
              className="rounded-lg border border-border bg-surface px-2 py-1 text-[11px] text-fg-muted hover:text-fg"
            >
              收合
            </button>
          </div>
        )}
      </div>

      {/* CompareViewport: Optimal relay vs. Common pitfall */}
      <CompareViewport
        left={{
          title: '最佳工具接力路線',
          badge: `${activeScenario.optimalPathIds.length} 步建議配置`,
          tone: 'success',
          content: (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-fg">{activeScenario.optimalSummary}</p>

              <ol className="space-y-2.5">
                {activeScenario.relaySteps.map((step, idx) => {
                  const tool = ECOSYSTEM_TOOL_MAP[step.toolId];
                  return (
                    <li
                      key={`${step.toolId}-${idx}`}
                      className="rounded-xl border border-accent/30 bg-card p-3"
                    >
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-fg">
                          <CheckCircle
                            size={15}
                            weight="fill"
                            className="text-accent"
                            aria-hidden="true"
                          />
                          Step {idx + 1} · {tool.name}
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
                          {tool.categoryLabel}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-fg">{step.stepTitle}</p>
                      <p className="mt-1 text-xs leading-relaxed text-fg-muted">{step.detail}</p>
                      <p className="mt-2 border-t border-border/60 pt-1.5 font-mono text-[11px] text-accent">
                        產出物：{step.output}
                      </p>
                    </li>
                  );
                })}
              </ol>

              <div className="rounded-lg border border-accent/30 bg-accent/10 px-3 py-2 text-xs text-fg">
                <span className="font-semibold text-accent">預期效益：</span>
                {activeScenario.optimalImpact}
              </div>
            </div>
          ),
        }}
        right={{
          title: '常見踩雷選法與原因',
          badge: `誤用：${ECOSYSTEM_TOOL_MAP[activeScenario.pitfallNodeId].name}`,
          tone: 'danger',
          content: (
            <div className="space-y-4">
              <div className="rounded-xl border border-danger/35 bg-danger/10 p-3">
                <div className="flex items-start gap-2">
                  <XCircle
                    size={18}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-fg">{activeScenario.pitfallTitle}</p>
                    <p className="text-xs leading-relaxed text-fg-muted">
                      {activeScenario.pitfallReason}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-[11px] font-semibold tracking-wide text-danger uppercase">
                  實際開發常見崩潰徵兆
                </p>
                <ul className="space-y-2">
                  {activeScenario.pitfallSymptoms.map((symptom, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border border-border/80 bg-card px-3 py-2 text-xs leading-relaxed text-fg"
                    >
                      <WarningCircle
                        size={15}
                        weight="duotone"
                        className="mt-0.5 shrink-0 text-danger"
                        aria-hidden="true"
                      />
                      <span>{symptom}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-fg">
                <span className="font-semibold text-warning">選型口訣：</span>
                {activeScenario.pitfallTakeaway}
              </div>
            </div>
          ),
        }}
      />
    </div>
  );
}
