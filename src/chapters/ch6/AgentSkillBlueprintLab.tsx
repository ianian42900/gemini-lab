import {
  ArrowCounterClockwise,
  CheckCircle,
  Cpu,
  Flask,
  Info,
  Play,
  ShieldCheck,
  ShieldWarning,
  Sliders,
  SkipForward,
  Stop,
  TerminalWindow,
  Warning,
  WarningOctagon,
  Wrench,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { FlowDiagram } from '../../components/common/FlowDiagram';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useAppStore } from '../../store/AppStoreContext';
import type { FlowEdge, FlowNode } from '../../types/flow';
import type { Ch6BlueprintConfig } from '../../types/state';
import {
  AGENT_MAP,
  AGENT_ROLES,
  BLUEPRINT_PRESETS,
  buildSimulationSteps,
  generateSkillMarkdown,
  isSameBlueprint,
  MCP_TOOL_MAP,
  MCP_TOOLS,
  sanitizeCh6Config,
  scanBlueprint,
  SKILL_TRIGGER_MAP,
  SKILL_TRIGGERS,
  type AgentRoleId,
  type McpPrivilegeBadge,
  type McpToolId,
  type SkillTriggerId,
} from './ch6Presets';

function getPrivilegeBadgeClass(badge: McpPrivilegeBadge): string {
  switch (badge) {
    case 'READ':
      return 'border-accent/40 bg-accent/10 text-accent';
    case 'WRITE':
      return 'border-warning/45 bg-warning/15 text-warning';
    case 'SAFE EXEC':
      return 'border-info/45 bg-info/10 text-info';
    case 'HIGH RISK EXEC':
    case 'HIGH RISK WRITE':
      return 'border-danger/55 bg-danger/15 text-danger';
  }
}

export function AgentSkillBlueprintLab() {
  const { state, updateLabConfig } = useAppStore();
  const reducedMotion = useReducedMotion();

  const blueprint = state.labConfigs.ch6Blueprint;
  const normalized = useMemo(() => sanitizeCh6Config(blueprint), [blueprint]);
  const diagnostics = useMemo(() => scanBlueprint(blueprint), [blueprint]);
  const simulationSteps = useMemo(
    () => buildSimulationSteps(blueprint, diagnostics),
    [blueprint, diagnostics]
  );
  const generatedSkillMd = useMemo(() => generateSkillMarkdown(blueprint), [blueprint]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(-1);
  const timerRef = useRef<number | null>(null);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // Reset simulation whenever blueprint configuration changes
  useEffect(() => {
    stopTimer();
    setIsPlaying(false);
    setCurrentStepIdx(-1);
  }, [blueprint.agents, blueprint.mcpTools, blueprint.skillTriggers]);

  // Step through simulation timeline when playing (respects reduced motion)
  useEffect(() => {
    if (!isPlaying) return;
    if (currentStepIdx >= simulationSteps.length - 1) {
      setIsPlaying(false);
      return;
    }

    if (reducedMotion) {
      setCurrentStepIdx(simulationSteps.length - 1);
      setIsPlaying(false);
      return;
    }

    timerRef.current = window.setTimeout(() => {
      setCurrentStepIdx((prev) => Math.min(prev + 1, simulationSteps.length - 1));
    }, 850);

    return () => stopTimer();
  }, [isPlaying, currentStepIdx, simulationSteps.length, reducedMotion]);

  const applyConfig = (next: Ch6BlueprintConfig) => {
    updateLabConfig('ch6Blueprint', next);
  };

  const toggleItem = <T extends string>(
    list: string[],
    id: T,
    key: keyof Ch6BlueprintConfig
  ) => {
    const exists = list.includes(id);
    const nextList = exists ? list.filter((item) => item !== id) : [...list, id];
    applyConfig({
      ...blueprint,
      [key]: nextList,
    });
  };

  const handleRunSimulation = () => {
    stopTimer();
    if (reducedMotion) {
      setCurrentStepIdx(simulationSteps.length - 1);
      setIsPlaying(false);
      return;
    }
    setCurrentStepIdx(0);
    setIsPlaying(true);
  };

  const handleStopSimulation = () => {
    stopTimer();
    setIsPlaying(false);
  };

  const handleStepForward = () => {
    stopTimer();
    setIsPlaying(false);
    setCurrentStepIdx((prev) => {
      if (prev < 0) return 0;
      return Math.min(prev + 1, simulationSteps.length - 1);
    });
  };

  const handleResetSimulation = () => {
    stopTimer();
    setIsPlaying(false);
    setCurrentStepIdx(-1);
  };

  const criticalCount = diagnostics.filter((d) => d.severity === 'critical').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;
  const infoCount = diagnostics.filter((d) => d.severity === 'info').length;

  const hasProgressive = normalized.skillTriggers.includes('progressive_disclosure');
  const hasMaxRetries = normalized.skillTriggers.includes('max_retries_2');
  const hasHumanGate = normalized.skillTriggers.includes('human_approval_gate');
  const highRiskTools = normalized.mcpTools.filter((id) => MCP_TOOL_MAP.get(id)?.highRisk);
  const triggerOnlyCount = normalized.skillTriggers.filter(
    (id) => SKILL_TRIGGER_MAP.get(id)?.category === 'trigger'
  ).length;

  // Build dynamic FlowDiagram topology
  const { flowNodes, flowEdges } = useMemo(() => {
    const nodes: FlowNode[] = [];
    const edges: FlowEdge[] = [];

    const topItems: Array<{ id: string; label: string; sublabel: string; tone: FlowNode['tone'] }> = [
      {
        id: 'trigger',
        label: 'Skill Trigger',
        sublabel: triggerOnlyCount > 0 ? `${triggerOnlyCount} 項觸發條件` : '手動觸發',
        tone: 'info',
      },
    ];

    if (normalized.agents.length === 0) {
      topItems.push({
        id: 'missing_agent',
        label: '無執行代理',
        sublabel: '請至少選取 1 角色',
        tone: 'danger',
      });
    } else {
      normalized.agents.forEach((agentId) => {
        const meta = AGENT_MAP.get(agentId);
        if (!meta) return;
        topItems.push({
          id: agentId,
          label: meta.enLabel,
          sublabel:
            agentId === 'planner'
              ? '任務拆解'
              : agentId === 'researcher'
                ? '唯讀查證'
                : agentId === 'executor'
                  ? '實際執行'
                  : '品質審查',
          tone:
            agentId === 'planner'
              ? 'thinking'
              : agentId === 'reviewer'
                ? 'accent'
                : 'info',
        });
      });
    }

    const totalTop = topItems.length;
    const usableWidth = 832; // 24..856
    const maxNodeWidth = 152;
    const gap = totalTop <= 2 ? 96 : totalTop === 3 ? 64 : totalTop === 4 ? 42 : 24;
    const nodeWidth = Math.min(maxNodeWidth, Math.floor((usableWidth - gap * (totalTop - 1)) / totalTop));
    const totalRowWidth = nodeWidth * totalTop + gap * (totalTop - 1);
    const startX = Math.round((880 - totalRowWidth) / 2);

    topItems.forEach((item, idx) => {
      nodes.push({
        id: item.id,
        label: item.label,
        sublabel: item.sublabel,
        x: startX + idx * (nodeWidth + gap),
        y: 38,
        width: nodeWidth,
        height: 62,
        tone: item.tone,
      });

      if (idx > 0) {
        const prevId = topItems[idx - 1].id;
        edges.push({
          id: item.id === 'missing_agent' ? 'e-trigger-missing' : `e-chain-${idx - 1}`,
          from: prevId,
          to: item.id,
          label: idx === 1 ? '觸發' : '交接',
        });
      }
    });

    // Bottom row: context, MCP boundary, guard gate, final output
    nodes.push(
      {
        id: 'skill_ctx',
        label: 'SKILL.md Context',
        sublabel: hasProgressive ? '3-Tier 漸進式揭露' : '全量載入（高 Token）',
        x: 24,
        y: 168,
        width: 184,
        height: 62,
        tone: hasProgressive ? 'accent' : 'warning',
      },
      {
        id: 'mcp_boundary',
        label: 'MCP Boundary',
        sublabel:
          normalized.mcpTools.length === 0
            ? '0 項工具（純文字）'
            : highRiskTools.length > 0
              ? `${normalized.mcpTools.length} 工具｜含高風險`
              : `${normalized.mcpTools.length} 項受控工具`,
        x: 236,
        y: 168,
        width: 204,
        height: 62,
        tone: highRiskTools.length > 0 ? 'danger' : normalized.mcpTools.length > 0 ? 'info' : 'default',
      },
      {
        id: 'guard_gate',
        label: 'Guardrail Gate',
        sublabel:
          hasMaxRetries && hasHumanGate
            ? '上限 2 次 + 人工審批'
            : hasMaxRetries
              ? '上限 2 次｜無審批'
              : hasHumanGate
                ? '人工審批｜無上限'
                : '缺乏終止/審批護欄',
        x: 468,
        y: 168,
        width: 196,
        height: 62,
        tone: hasMaxRetries && (highRiskTools.length === 0 || hasHumanGate) ? 'accent' : 'warning',
      },
      {
        id: 'output',
        label: 'Verified Output',
        sublabel:
          criticalCount > 0
            ? `${criticalCount} Critical 阻斷`
            : warningCount > 0
              ? `${warningCount} Warning 提示`
              : '可匯出 SKILL.md',
        x: 692,
        y: 168,
        width: 164,
        height: 62,
        tone: criticalCount > 0 ? 'danger' : warningCount > 0 ? 'warning' : 'accent',
      }
    );

    edges.push({
      id: 'e-trigger-ctx',
      from: 'trigger',
      to: 'skill_ctx',
      label: hasProgressive ? '按需' : '全量',
      dashed: hasProgressive,
    });

    const toolCallerId = normalized.agents.includes('executor')
      ? 'executor'
      : normalized.agents.includes('researcher')
        ? 'researcher'
        : normalized.agents[0] ?? 'trigger';

    if (normalized.agents.length > 0) {
      edges.push({
        id: 'e-agent-mcp',
        from: toolCallerId,
        to: 'mcp_boundary',
        label: normalized.mcpTools.length > 0 ? 'MCP' : '無工具',
        dashed: normalized.mcpTools.length === 0,
      });
    }

    if (normalized.agents.includes('reviewer')) {
      edges.push({
        id: 'e-review-guard',
        from: 'reviewer',
        to: 'guard_gate',
        label: hasMaxRetries ? '上限2次' : '無上限!',
      });
    }

    edges.push(
      {
        id: 'e-mcp-guard',
        from: 'mcp_boundary',
        to: 'guard_gate',
        label: highRiskTools.length > 0 ? (hasHumanGate ? '待簽核' : '過權!') : '檢核',
      },
      {
        id: 'e-guard-output',
        from: 'guard_gate',
        to: 'output',
        label: criticalCount > 0 ? '風險' : '輸出',
      }
    );

    return { flowNodes: nodes, flowEdges: edges };
  }, [
    normalized,
    triggerOnlyCount,
    hasProgressive,
    hasMaxRetries,
    hasHumanGate,
    highRiskTools.length,
    criticalCount,
    warningCount,
  ]);

  // Compute node & edge highlight sets from diagnostics + active simulation step
  const errorNodeIds = useMemo(() => {
    const set = new Set<string>();
    diagnostics
      .filter((d) => d.severity === 'critical' || d.id === 'no-agents')
      .forEach((d) => d.nodeIds.forEach((id) => set.add(id)));
    return Array.from(set);
  }, [diagnostics]);

  const errorEdgeIds = useMemo(() => {
    const set = new Set<string>();
    diagnostics
      .filter((d) => d.severity === 'critical' || d.id === 'no-agents')
      .forEach((d) => d.edgeIds.forEach((id) => set.add(id)));
    return Array.from(set);
  }, [diagnostics]);

  const warningNodeIds = useMemo(() => {
    const errorSet = new Set(errorNodeIds);
    const set = new Set<string>();
    diagnostics
      .filter((d) => d.severity === 'warning')
      .forEach((d) => d.nodeIds.forEach((id) => {
        if (!errorSet.has(id)) set.add(id);
      }));
    return Array.from(set);
  }, [diagnostics, errorNodeIds]);

  const currentStep = currentStepIdx >= 0 ? simulationSteps[currentStepIdx] : null;
  const visibleTrace = currentStepIdx >= 0 ? simulationSteps.slice(0, currentStepIdx + 1) : [];

  const activeNodeIds = currentStep ? currentStep.activeNodeIds : [];
  const activeEdgeIds = currentStep ? currentStep.activeEdgeIds : [];
  const successNodeIds =
    currentStepIdx === simulationSteps.length - 1 && criticalCount === 0 && infoCount === 0
      ? ['output', 'guard_gate', ...normalized.agents]
      : [];

  return (
    <div className="space-y-6">
      {/* Presets bar */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Flask size={20} weight="duotone" className="text-accent" aria-hidden="true" />
              <h3 className="font-mono text-base font-bold text-fg">
                快速情境預設（一鍵載入藍圖）
              </h3>
            </div>
            <p className="text-xs text-fg-muted">
              藍圖設定會自動保存至瀏覽器 localStorage；點擊預設可立即對比安全架構與失控腳本。
            </p>
          </div>
          <span
            className={`rounded-full border px-2.5 py-1 font-mono text-xs font-semibold ${
              criticalCount > 0
                ? 'border-danger/50 bg-danger/15 text-danger'
                : warningCount > 0
                  ? 'border-warning/50 bg-warning/15 text-warning'
                  : infoCount > 0
                    ? 'border-info/50 bg-info/15 text-info'
                    : 'border-accent/50 bg-accent/15 text-accent'
            }`}
          >
            {criticalCount > 0
              ? `Critical: ${criticalCount} / Warning: ${warningCount}`
              : warningCount > 0
                ? `Warning: ${warningCount} 項待優化`
                : infoCount > 0
                  ? `Info: ${infoCount} 項提示`
                  : '掃描通過：0 項缺陷'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {BLUEPRINT_PRESETS.map((preset) => {
            const active = isSameBlueprint(blueprint, preset.config);
            const activeTone =
              preset.tone === 'success'
                ? 'border-accent bg-accent/12'
                : preset.tone === 'danger'
                  ? 'border-danger bg-danger/12'
                  : 'border-info bg-info/12';
            const badgeTone =
              preset.tone === 'success'
                ? 'border-accent/40 bg-accent/15 text-accent'
                : preset.tone === 'danger'
                  ? 'border-danger/45 bg-danger/15 text-danger'
                  : 'border-info/40 bg-info/15 text-info';

            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyConfig(preset.config)}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? activeTone
                    : 'border-border bg-muted/40 hover:border-info/50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${badgeTone}`}>
                    {preset.badge}
                  </span>
                  {active && (
                    <span className="font-mono text-[10px] font-semibold text-fg-muted">
                      目前套用
                    </span>
                  )}
                </div>
                <span className="mt-2 font-mono text-sm font-bold text-fg">{preset.label}</span>
                <span className="mt-1 text-xs leading-relaxed text-fg-muted">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggleable builder cards */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Group 1: Agent roles */}
        <section
          aria-labelledby="ch6-agents-heading"
          className="rounded-2xl border border-border bg-card p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu size={18} weight="duotone" className="text-thinking" aria-hidden="true" />
              <h4 id="ch6-agents-heading" className="font-mono text-sm font-bold text-fg">
                Agent 角色卡
              </h4>
            </div>
            <span className="font-mono text-[11px] text-fg-muted">
              已選 {normalized.agents.length}/{AGENT_ROLES.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {AGENT_ROLES.map((role) => {
              const selected = normalized.agents.includes(role.id);
              return (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleItem<AgentRoleId>(normalized.agents, role.id, 'agents')}
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-thinking/60 bg-thinking/12'
                      : 'border-border/80 bg-muted/35 hover:border-thinking/40'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-fg">{role.label}</span>
                      <code className="rounded bg-bg/70 px-1 py-0.5 text-[10px] text-fg-muted">
                        {role.id}
                      </code>
                    </div>
                    <p className="text-xs leading-relaxed text-fg-muted">{role.description}</p>
                  </div>
                  <CheckCircle
                    size={18}
                    weight={selected ? 'fill' : 'regular'}
                    className={`mt-0.5 shrink-0 ${selected ? 'text-thinking' : 'text-fg-muted/40'}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Group 2: MCP tools */}
        <section
          aria-labelledby="ch6-mcp-heading"
          className="rounded-2xl border border-border bg-card p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench size={18} weight="duotone" className="text-info" aria-hidden="true" />
              <h4 id="ch6-mcp-heading" className="font-mono text-sm font-bold text-fg">
                MCP 工具卡（最小權限）
              </h4>
            </div>
            <span className="font-mono text-[11px] text-fg-muted">
              已選 {normalized.mcpTools.length}/{MCP_TOOLS.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {MCP_TOOLS.map((tool) => {
              const selected = normalized.mcpTools.includes(tool.id);
              const selectedBorder = tool.highRisk
                ? 'border-danger/65 bg-danger/12'
                : tool.scope === 'write'
                  ? 'border-warning/60 bg-warning/10'
                  : 'border-info/60 bg-info/12';

              return (
                <button
                  key={tool.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleItem<McpToolId>(normalized.mcpTools, tool.id, 'mcpTools')}
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? selectedBorder
                      : 'border-border/80 bg-muted/35 hover:border-info/40'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-xs font-bold text-fg">{tool.label}</code>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] font-bold ${getPrivilegeBadgeClass(tool.badge)}`}
                      >
                        {tool.badge}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-fg-muted">{tool.description}</p>
                  </div>
                  <CheckCircle
                    size={18}
                    weight={selected ? 'fill' : 'regular'}
                    className={`mt-0.5 shrink-0 ${
                      selected
                        ? tool.highRisk
                          ? 'text-danger'
                          : 'text-info'
                        : 'text-fg-muted/40'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Group 3: Skill triggers & guardrails */}
        <section
          aria-labelledby="ch6-triggers-heading"
          className="rounded-2xl border border-border bg-card p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders size={18} weight="duotone" className="text-accent" aria-hidden="true" />
              <h4 id="ch6-triggers-heading" className="font-mono text-sm font-bold text-fg">
                Skill 觸發與護欄條件
              </h4>
            </div>
            <span className="font-mono text-[11px] text-fg-muted">
              已選 {normalized.skillTriggers.length}/{SKILL_TRIGGERS.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {SKILL_TRIGGERS.map((item) => {
              const selected = normalized.skillTriggers.includes(item.id);
              const isGuardrail = item.category === 'guardrail';
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    toggleItem<SkillTriggerId>(normalized.skillTriggers, item.id, 'skillTriggers')
                  }
                  className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? 'border-accent/60 bg-accent/12'
                      : 'border-border/80 bg-muted/35 hover:border-accent/40'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-xs font-bold text-fg">{item.label}</code>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                          isGuardrail
                            ? 'border-accent/40 bg-accent/10 text-accent'
                            : 'border-info/40 bg-info/10 text-info'
                        }`}
                      >
                        {item.categoryLabel}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-fg-muted">{item.description}</p>
                  </div>
                  <CheckCircle
                    size={18}
                    weight={selected ? 'fill' : 'regular'}
                    className={`mt-0.5 shrink-0 ${selected ? 'text-accent' : 'text-fg-muted/40'}`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Simulation & Diagram */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h4 className="font-mono text-base font-bold text-fg">
              即時交接拓撲與模擬演練
            </h4>
            <p className="text-xs text-fg-muted">
              紅框表示 Critical 安全/死迴圈缺陷，黃框表示 Warning 優化建議，藍框為目前演練交接節點。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPlaying ? (
              <button
                type="button"
                onClick={handleStopSimulation}
                className="inline-flex items-center gap-1.5 rounded-xl border border-warning/50 bg-warning/15 px-3.5 py-2 text-xs font-semibold text-warning hover:bg-warning/25"
              >
                <Stop size={15} weight="fill" aria-hidden="true" />
                <span>暫停演練</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunSimulation}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-on-accent hover:opacity-90"
              >
                <Play size={15} weight="fill" aria-hidden="true" />
                <span>模擬演練</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleStepForward}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-fg hover:border-info/50"
            >
              <SkipForward size={15} aria-hidden="true" />
              <span>單步</span>
            </button>
            <button
              type="button"
              onClick={handleResetSimulation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-fg-muted hover:text-fg"
            >
              <ArrowCounterClockwise size={15} aria-hidden="true" />
              <span>重置</span>
            </button>
          </div>
        </div>

        <FlowDiagram
          nodes={flowNodes}
          edges={flowEdges}
          activeNodeIds={activeNodeIds}
          activeEdgeIds={activeEdgeIds}
          errorNodeIds={errorNodeIds}
          errorEdgeIds={errorEdgeIds}
          warningNodeIds={warningNodeIds}
          successNodeIds={successNodeIds}
          viewBoxWidth={880}
          viewBoxHeight={258}
          title="Agent / MCP / Skill 藍圖交接與缺陷掃描圖"
          caption={
            currentStep
              ? `[${currentStep.timestamp}] ${currentStep.actor} — ${currentStep.action}`
              : '點擊「模擬演練」觀察角色交接順序與護欄攔截時機；偵測到缺陷的節點會直接以紅/黃色標註。'
          }
        />

        {/* Trace log + Defect scanner side-by-side */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Live Execution Trace Log */}
          <div className="flex flex-col rounded-xl border border-border bg-surface/80">
            <div className="flex items-center justify-between border-b border-border/80 bg-muted/60 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <TerminalWindow size={16} weight="duotone" className="text-info" aria-hidden="true" />
                <span className="font-mono text-xs font-semibold text-fg">執行追蹤日誌（Trace Log）</span>
              </div>
              <span className="font-mono text-[11px] text-fg-muted">
                步驟 {visibleTrace.length}/{simulationSteps.length}
              </span>
            </div>

            <div className="custom-scroll max-h-72 flex-1 space-y-2 overflow-y-auto p-3.5">
              {visibleTrace.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-center text-xs text-fg-muted">
                  尚未啟動演練。按下上方「模擬演練」或「單步」檢視交接封包與護欄事件。
                </div>
              ) : (
                visibleTrace.map((step) => {
                  const toneClass =
                    step.status === 'error'
                      ? 'border-danger/45 bg-danger/10'
                      : step.status === 'warning'
                        ? 'border-warning/45 bg-warning/10'
                        : step.status === 'success'
                          ? 'border-accent/45 bg-accent/10'
                          : 'border-border/80 bg-muted/40';
                  const badgeText =
                    step.status === 'error'
                      ? 'text-danger'
                      : step.status === 'warning'
                        ? 'text-warning'
                        : step.status === 'success'
                          ? 'text-accent'
                          : 'text-info';

                  return (
                    <div key={step.id} className={`rounded-lg border p-3 text-xs ${toneClass}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`font-mono font-bold ${badgeText}`}>
                          [{step.timestamp}] {step.actor}
                        </span>
                        <span className="font-mono text-[10px] uppercase text-fg-muted">
                          {step.status}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-fg">{step.action}</p>
                      <p className="mt-1 leading-relaxed text-fg-muted">{step.traceDetail}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Deterministic Architecture Defect Scanner */}
          <div className="flex flex-col rounded-xl border border-border bg-surface/80">
            <div className="flex items-center justify-between border-b border-border/80 bg-muted/60 px-4 py-2.5">
              <div className="flex items-center gap-2">
                {criticalCount > 0 ? (
                  <ShieldWarning size={16} weight="fill" className="text-danger" aria-hidden="true" />
                ) : warningCount > 0 ? (
                  <Warning size={16} weight="fill" className="text-warning" aria-hidden="true" />
                ) : (
                  <ShieldCheck size={16} weight="fill" className="text-accent" aria-hidden="true" />
                )}
                <span className="font-mono text-xs font-semibold text-fg">
                  架構缺陷掃描器（Deterministic Scanner）
                </span>
              </div>
              <span className="font-mono text-[11px] text-fg-muted">
                {diagnostics.length} 項發現
              </span>
            </div>

            <div className="custom-scroll max-h-72 flex-1 space-y-2.5 overflow-y-auto p-3.5">
              {diagnostics.length === 0 ? (
                <div className="flex items-start gap-3 rounded-lg border border-accent/45 bg-accent/10 p-4 text-xs">
                  <CheckCircle size={20} weight="fill" className="shrink-0 text-accent" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-mono font-bold text-accent">通過所有架構安全檢查</p>
                    <p className="leading-relaxed text-fg-muted">
                      具備明確的代理分工、最小權限工具邊界、終止重試上限與漸進式揭露策略，可直接複製下方 SKILL.md 藍圖。
                    </p>
                  </div>
                </div>
              ) : (
                diagnostics.map((item) => {
                  const boxClass =
                    item.severity === 'critical'
                      ? 'border-danger/50 bg-danger/10'
                      : item.severity === 'warning'
                        ? 'border-warning/45 bg-warning/10'
                        : 'border-info/45 bg-info/10';
                  const titleClass =
                    item.severity === 'critical'
                      ? 'text-danger'
                      : item.severity === 'warning'
                        ? 'text-warning'
                        : 'text-info';
                  const IconComp =
                    item.severity === 'critical'
                      ? WarningOctagon
                      : item.severity === 'warning'
                        ? Warning
                        : Info;

                  return (
                    <article key={item.id} className={`rounded-lg border p-3 text-xs ${boxClass}`}>
                      <div className="flex items-start gap-2">
                        <IconComp
                          size={16}
                          weight="fill"
                          className={`mt-0.5 shrink-0 ${titleClass}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 space-y-1">
                          <h5 className={`font-mono font-bold ${titleClass}`}>{item.title}</h5>
                          <p className="leading-relaxed text-fg">{item.detail}</p>
                          <p className="leading-relaxed text-fg-muted">
                            <strong className="text-fg">建議修正：</strong>
                            {item.remediation}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live SKILL.md Generator */}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h4 className="font-mono text-base font-bold text-fg">
              即時 SKILL.md 藍圖產生器（純瀏覽器組裝・零本機寫檔）
            </h4>
            <p className="text-xs text-fg-muted">
              依你目前選取的角色、MCP 權限範圍與護欄動態產生標準 YAML Frontmatter 與結構化指令；點擊右側即可一鍵複製。
            </p>
          </div>
          {criticalCount > 0 && (
            <span className="rounded-lg border border-danger/45 bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger">
              內含未修正的 Critical 風險標記
            </span>
          )}
        </div>

        <CodeSnippetBox
          title="SKILL.md"
          language="markdown"
          verifiedSdk={false}
          code={generatedSkillMd}
        />
      </section>
    </div>
  );
}
