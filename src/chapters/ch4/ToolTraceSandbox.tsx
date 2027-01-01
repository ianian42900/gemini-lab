import {
  ArrowSquareOut,
  ArrowsClockwise,
  BracketsCurly,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Code,
  Globe,
  Info,
  Lightning,
  Pause,
  Play,
  Terminal,
  WarningOctagon,
  Wrench,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BreakItToggle } from '../../components/common/BreakItToggle';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { FlowDiagram } from '../../components/common/FlowDiagram';
import { ModeBadge } from '../../components/common/ModeBadge';
import { DEFAULT_LIVE_MODEL } from '../../config/models';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { generateGeminiContent } from '../../services/geminiClient';
import { useAppStore } from '../../store/AppStoreContext';
import type { GeminiContent, GeminiGroundingChunk } from '../../types/gemini';
import {
  CH4_FX_TOOL_DECLARATIONS,
  CH4_SCENARIOS,
  CH4_TRACE_EDGES,
  CH4_TRACE_NODES,
  executeLocalFxTool,
  getCh4Scenario,
  type Ch4Scenario,
  type Ch4ScenarioId,
  type TraceStepData,
} from './ch4Scenarios';

interface LiveRunState {
  scenarioId: Ch4ScenarioId;
  steps: TraceStepData[];
  roundTrips: number;
  totalLatencyMs: number;
  model: string;
  ranAt: string;
}

type PlaybackSpeed = 'slow' | 'normal';

const SPEED_INTERVAL_MS: Record<PlaybackSpeed, number> = {
  slow: 1800,
  normal: 950,
};

function isSafeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getScenarioIcon(kind: Ch4Scenario['toolKind']) {
  if (kind === 'google_search') return Globe;
  if (kind === 'code_execution') return Code;
  return Wrench;
}

export function ToolTraceSandbox() {
  const { state, updateLabConfig, runMode, hasApiKey, apiKey } = useAppStore();
  const reducedMotion = useReducedMotion();

  const activeScenario = getCh4Scenario(state.labConfigs.ch4ScenarioId);
  const [currentStep, setCurrentStep] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>('slow');
  const [breakMissingSig, setBreakMissingSig] = useState(false);

  // Live trace execution state
  const [isRunningLive, setIsRunningLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<LiveRunState | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Clear live state error or abort on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Auto-play stepping timer (respects reduced motion by allowing gentler stepping without blinking)
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = reducedMotion
      ? Math.max(SPEED_INTERVAL_MS[speed], 1800)
      : SPEED_INTERVAL_MS[speed];

    const timer = window.setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= 6) {
          setIsPlaying(false);
          return 6;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, reducedMotion]);

  const activeLiveForScenario =
    liveResult && liveResult.scenarioId === activeScenario.id ? liveResult : null;

  const steps = activeLiveForScenario ? activeLiveForScenario.steps : activeScenario.steps;
  const activeStepData = steps[Math.min(Math.max(currentStep, 1), steps.length) - 1];
  const isShowingBrokenPacket = breakMissingSig && currentStep === 5;

  const handleSelectScenario = (nextId: Ch4ScenarioId) => {
    if (nextId === activeScenario.id) return;
    abortRef.current?.abort();
    setIsRunningLive(false);
    setLiveError(null);
    setIsPlaying(false);
    setCurrentStep(1);
    setBreakMissingSig(false);
    updateLabConfig('ch4ScenarioId', nextId);
  };

  const handleBreakToggle = (checked: boolean) => {
    setBreakMissingSig(checked);
    if (checked) {
      setIsPlaying(false);
      setCurrentStep(5);
    }
  };

  const handlePrev = () => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const handleNext = () => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.min(6, prev + 1));
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (currentStep >= 6) {
      setCurrentStep(1);
    }
    setIsPlaying(true);
  };

  const handleReplay = () => {
    setCurrentStep(1);
    setIsPlaying(true);
  };

  const handleNodeClick = (nodeId: string) => {
    const idx = CH4_TRACE_NODES.findIndex((n) => n.id === nodeId);
    if (idx >= 0) {
      setIsPlaying(false);
      setCurrentStep(idx + 1);
    }
  };

  const runLiveTrace = async () => {
    if (!hasApiKey || runMode !== 'live') return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRunningLive(true);
    setLiveError(null);
    setIsPlaying(false);
    setBreakMissingSig(false);

    const model = DEFAULT_LIVE_MODEL;
    const scenario = activeScenario;

    try {
      if (scenario.id === 'fx-compound') {
        const turn1Contents: GeminiContent[] = [
          { role: 'user', parts: [{ text: scenario.prompt }] },
        ];
        const tools = [{ functionDeclarations: CH4_FX_TOOL_DECLARATIONS }];

        const turn1 = await generateGeminiContent({
          apiKey,
          model,
          contents: turn1Contents,
          tools,
          thinkingConfig: { includeThoughts: true, thinkingBudget: 1024 },
          signal: controller.signal,
        });

        if (!turn1.ok) {
          setLiveError(`Turn 1 失敗：${turn1.error}`);
          return;
        }

        let totalLatency = turn1.latencyMs;
        let roundTrips = 1;
        const conversation: GeminiContent[] = [...turn1Contents];
        const executionLogs: Array<{ name: string; args: Record<string, unknown>; output: Record<string, unknown> }> = [];
        let lastOutcome = turn1;
        const firstThought = turn1.thoughtSummary || '（模型未回傳獨立 thought summary，或直接決定派發工具）';
        const firstFunctionCalls = [...turn1.functionCalls];
        const firstRawModelContent = turn1.rawModelContent;

        // Loop up to 3 hops in case the model requests tools sequentially instead of in parallel
        let hops = 0;
        while (lastOutcome.functionCalls.length > 0 && lastOutcome.rawModelContent && hops < 3) {
          hops += 1;
          conversation.push(lastOutcome.rawModelContent);

          const toolResponseParts = lastOutcome.functionCalls.map((fc) => {
            const output = executeLocalFxTool(fc.name, fc.args);
            executionLogs.push({ name: fc.name, args: fc.args, output });
            return {
              functionResponse: {
                name: fc.name,
                response: output,
              },
            };
          });

          conversation.push({
            role: 'user',
            parts: toolResponseParts,
          });

          const nextTurn = await generateGeminiContent({
            apiKey,
            model,
            contents: conversation,
            tools,
            thinkingConfig: { includeThoughts: true, thinkingBudget: 1024 },
            signal: controller.signal,
          });

          roundTrips += 1;
          totalLatency += nextTurn.latencyMs;

          if (!nextTurn.ok) {
            setLiveError(`Turn ${roundTrips} 失敗：${nextTurn.error}`);
            return;
          }
          lastOutcome = nextTurn;
        }

        const builtSteps: TraceStepData[] = [
          {
            stepNumber: 1,
            nodeId: 'user',
            phaseLabel: 'Live Turn 1 Request',
            directionBadge: 'Client → API',
            title: '真實送出使用者提問與 tools 宣告',
            summary: `已直連 ${model}，總共完成 ${roundTrips} 次 API 往返（總耗時 ${totalLatency} ms）。`,
            packetTitle: 'live_turn1_request.json',
            packet: {
              model,
              contents: turn1Contents,
              tools,
              thinkingConfig: { includeThoughts: true, thinkingBudget: 1024 },
            },
          },
          {
            stepNumber: 2,
            nodeId: 'thinking',
            phaseLabel: 'Live Thinking',
            directionBadge: 'Gemini 內部推理',
            title: '模型真實規劃摘要',
            summary: `Turn 1 耗時 ${turn1.latencyMs} ms，回傳 ${firstFunctionCalls.length} 個 functionCall。`,
            packetTitle: 'live_turn1_thought.json',
            packet: {
              thoughtSummary: firstThought,
              usageMetadata: turn1.usageMetadata ?? null,
              hasThoughtSignature: Boolean(
                firstRawModelContent?.parts?.some((p) => Boolean(p.thoughtSignature))
              ),
            },
          },
          {
            stepNumber: 3,
            nodeId: 'tool-call',
            phaseLabel: 'Live Turn 1 Response',
            directionBadge: 'API → Client',
            title: '真實 functionCall 與 rawModelContent',
            summary:
              firstFunctionCalls.length > 0
                ? `收到 ${firstFunctionCalls.map((c) => c.name).join('、')} 呼叫指令，完整保留 thoughtSignature。`
                : '本次模型直接回覆文字，未發出 functionCall。',
            packetTitle: 'live_turn1_response.json',
            packet: firstRawModelContent ?? turn1.rawResponse,
          },
          {
            stepNumber: 4,
            nodeId: 'external',
            phaseLabel: 'Local JS Execution',
            directionBadge: 'Browser Runtime 執行',
            title: '執行本地決定性 JS 工具函式',
            summary: `已在瀏覽器端執行 ${executionLogs.length} 次工具呼叫，將結果準備回填至後續回合。`,
            packetTitle: 'live_local_execution.json',
            packet: { executedBy: 'browser_deterministic_js', logs: executionLogs },
            stdout:
              executionLogs.length > 0
                ? executionLogs
                    .map(
                      (log) =>
                        `> ${log.name}(${JSON.stringify(log.args)}) => ${JSON.stringify(log.output)}`
                    )
                    .join('\n')
                : '本次未觸發本地工具執行。',
          },
          {
            stepNumber: 5,
            nodeId: 'tool-response',
            phaseLabel: `Live Turn ${roundTrips} Request`,
            directionBadge: 'Client → API',
            title: '原樣附帶 rawModelContent + functionResponse',
            summary: `已保留完整多輪對話歷史（共 ${conversation.length} 則 Content），安全送出最後一輪請求。`,
            packetTitle: 'live_turn2_request.json',
            packet: { model, contents: conversation },
          },
          {
            stepNumber: 6,
            nodeId: 'final',
            phaseLabel: `Live Response (${roundTrips} 輪)`,
            directionBadge: 'API → Client',
            title: '真實整合輸出最終答案',
            summary: `完成！總耗時 ${totalLatency} ms，共計 ${roundTrips} 次 API 往返。`,
            packetTitle: 'live_final_response.json',
            packet: {
              text: lastOutcome.text,
              finishReason: lastOutcome.finishReason,
              usageMetadata: lastOutcome.usageMetadata,
              rawResponse: lastOutcome.rawResponse,
            },
          },
        ];

        setLiveResult({
          scenarioId: scenario.id,
          steps: builtSteps,
          roundTrips,
          totalLatencyMs: totalLatency,
          model,
          ranAt: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
        });
        setCurrentStep(6);
        return;
      }

      if (scenario.id === 'search-grounding') {
        const res = await generateGeminiContent({
          apiKey,
          model,
          contents: [{ role: 'user', parts: [{ text: scenario.prompt }] }],
          tools: [{ googleSearch: {} }],
          signal: controller.signal,
        });

        if (!res.ok) {
          setLiveError(`Google Search 呼叫失敗：${res.error}`);
          return;
        }

        const queries = res.groundingMetadata?.webSearchQueries ?? [];
        const chunks: GeminiGroundingChunk[] = res.groundingMetadata?.groundingChunks ?? [];

        const builtSteps: TraceStepData[] = [
          {
            stepNumber: 1,
            nodeId: 'user',
            phaseLabel: 'Live Request',
            directionBadge: 'Client → API',
            title: '送出 googleSearch 原生工具請求',
            summary: `已直連 ${model}，單輪往返耗時 ${res.latencyMs} ms。`,
            packetTitle: 'live_search_request.json',
            packet: {
              model,
              contents: [{ role: 'user', parts: [{ text: scenario.prompt }] }],
              tools: [{ googleSearch: {} }],
            },
          },
          {
            stepNumber: 2,
            nodeId: 'thinking',
            phaseLabel: 'Live Planning',
            directionBadge: 'Gemini 內部規劃',
            title: '檢視模型產生的搜尋關鍵字',
            summary:
              queries.length > 0
                ? `模型自動生成 ${queries.length} 組搜尋詞。`
                : '本次回答未回傳獨立 webSearchQueries。',
            packetTitle: 'live_search_queries.json',
            packet: { webSearchQueries: queries },
            groundingQueries: queries,
          },
          {
            stepNumber: 3,
            nodeId: 'tool-call',
            phaseLabel: 'Native Dispatch',
            directionBadge: 'Google 雲端內部',
            title: '雲端自動執行 Google Search（1 輪往返）',
            summary: 'Google 伺服器端自動完成搜尋派發，不需 Client 端介入處理。',
            packetTitle: 'live_native_dispatch.json',
            packet: { host: 'google_managed_runtime', tool: 'googleSearch', queries },
            groundingQueries: queries,
          },
          {
            stepNumber: 4,
            nodeId: 'external',
            phaseLabel: 'Live Web Retrieval',
            directionBadge: 'Google Search 索引',
            title: `真實檢索到 ${chunks.length} 筆引用來源`,
            summary: '下方列出可點擊驗證的 groundingChunks 來源連結。',
            packetTitle: 'live_grounding_chunks.json',
            packet: { groundingChunks: chunks },
            groundingQueries: queries,
            groundingChunks: chunks,
          },
          {
            stepNumber: 5,
            nodeId: 'tool-response',
            phaseLabel: 'Live Metadata',
            directionBadge: 'API 回傳結構',
            title: '完整 groundingMetadata 封包',
            summary: '可於系統前端依此欄位顯示引用角標與連結清單。',
            packetTitle: 'live_grounding_metadata.json',
            packet: res.groundingMetadata ?? { note: '無 groundingMetadata 回傳' },
            groundingQueries: queries,
            groundingChunks: chunks,
          },
          {
            stepNumber: 6,
            nodeId: 'final',
            phaseLabel: 'Live Response (1 輪)',
            directionBadge: 'API → Client',
            title: '真實聯網查證回答',
            summary: `單次往返完成（${res.latencyMs} ms），共取得 ${chunks.length} 筆來源引用。`,
            packetTitle: 'live_search_response.json',
            packet: {
              text: res.text,
              finishReason: res.finishReason,
              usageMetadata: res.usageMetadata,
              groundingMetadata: res.groundingMetadata,
            },
            groundingQueries: queries,
            groundingChunks: chunks,
          },
        ];

        setLiveResult({
          scenarioId: scenario.id,
          steps: builtSteps,
          roundTrips: 1,
          totalLatencyMs: res.latencyMs,
          model,
          ranAt: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
        });
        setCurrentStep(6);
        return;
      }

      // code-execution
      const res = await generateGeminiContent({
        apiKey,
        model,
        contents: [{ role: 'user', parts: [{ text: scenario.prompt }] }],
        tools: [{ codeExecution: {} }],
        signal: controller.signal,
      });

      if (!res.ok) {
        setLiveError(`Code Execution 呼叫失敗：${res.error}`);
        return;
      }

      const rawResp = res.rawResponse as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              text?: string;
              executableCode?: { language?: string; code?: string };
              codeExecutionResult?: { outcome?: string; output?: string };
            }>;
          };
        }>;
      };
      const rawParts = rawResp?.candidates?.[0]?.content?.parts ?? [];
      const codeParts = rawParts.filter((p) => p.executableCode?.code);
      const resultParts = rawParts.filter((p) => p.codeExecutionResult);
      const joinedCode = codeParts.map((p) => p.executableCode?.code ?? '').join('\n\n');
      const joinedStdout = resultParts
        .map((p) => p.codeExecutionResult?.output ?? '')
        .join('\n')
        .trim();

      const builtSteps: TraceStepData[] = [
        {
          stepNumber: 1,
          nodeId: 'user',
          phaseLabel: 'Live Request',
          directionBadge: 'Client → API',
          title: '送出 codeExecution 原生沙盒請求',
          summary: `已直連 ${model}，單輪往返耗時 ${res.latencyMs} ms。`,
          packetTitle: 'live_code_request.json',
          packet: {
            model,
            contents: [{ role: 'user', parts: [{ text: scenario.prompt }] }],
            tools: [{ codeExecution: {} }],
          },
        },
        {
          stepNumber: 2,
          nodeId: 'thinking',
          phaseLabel: 'Live Planning',
          directionBadge: 'Gemini 內部規劃',
          title: '模型決定交由 Python 沙盒運算',
          summary: `本次回應共產出 ${codeParts.length} 段可執行程式碼與 ${resultParts.length} 段執行輸出。`,
          packetTitle: 'live_code_summary.json',
          packet: {
            executableCodeBlocks: codeParts.length,
            executionResultBlocks: resultParts.length,
            usageMetadata: res.usageMetadata ?? null,
          },
        },
        {
          stepNumber: 3,
          nodeId: 'tool-call',
          phaseLabel: 'Live executableCode',
          directionBadge: 'Gemini → 沙盒',
          title: '真實產生的 Python 程式碼',
          summary: '可直接檢核模型撰寫的蒙地卡羅抽樣邏輯與變數假設。',
          packetTitle: 'live_executable_code.json',
          packet: codeParts.length > 0 ? codeParts : { note: '本次未回傳 executableCode part' },
          codePreview: joinedCode || undefined,
        },
        {
          stepNumber: 4,
          nodeId: 'external',
          phaseLabel: 'Live Sandbox Run',
          directionBadge: 'Google 隔離容器',
          title: '雲端隔離容器實際執行輸出',
          summary: '由 Google 沙盒真實跑出，並非模型預測文字。',
          packetTitle: 'live_sandbox_output.json',
          packet: resultParts.length > 0 ? resultParts : { note: '本次未回傳 codeExecutionResult' },
          stdout: joinedStdout || undefined,
        },
        {
          stepNumber: 5,
          nodeId: 'tool-response',
          phaseLabel: 'Live Result Part',
          directionBadge: '沙盒 → Gemini',
          title: 'codeExecutionResult 回填上下文',
          summary: '確認執行結果狀態（outcome）與 stdout 內容。',
          packetTitle: 'live_code_result_part.json',
          packet: resultParts.length > 0 ? resultParts : res.rawResponse,
          stdout: joinedStdout || undefined,
        },
        {
          stepNumber: 6,
          nodeId: 'final',
          phaseLabel: 'Live Response (1 輪)',
          directionBadge: 'API → Client',
          title: '真實整合輸出蒙地卡羅結論',
          summary: `單次往返完成（${res.latencyMs} ms）。`,
          packetTitle: 'live_code_final_response.json',
          packet: {
            text: res.text,
            finishReason: res.finishReason,
            usageMetadata: res.usageMetadata,
          },
          stdout: joinedStdout || undefined,
        },
      ];

      setLiveResult({
        scenarioId: scenario.id,
        steps: builtSteps,
        roundTrips: 1,
        totalLatencyMs: res.latencyMs,
        model,
        ranAt: new Date().toLocaleTimeString('zh-TW', { hour12: false }),
      });
      setCurrentStep(6);
    } finally {
      setIsRunningLive(false);
    }
  };

  // Compute FlowDiagram highlight states
  const diagramState = useMemo(() => {
    const activeNodeIds: string[] = [];
    const successNodeIds: string[] = [];
    const errorNodeIds: string[] = [];
    const activeEdgeIds: string[] = [];
    const errorEdgeIds: string[] = [];

    for (let i = 0; i < CH4_TRACE_NODES.length; i += 1) {
      const stepNum = i + 1;
      const nodeId = CH4_TRACE_NODES[i].id;
      if (breakMissingSig && stepNum === 5) {
        errorNodeIds.push(nodeId);
        continue;
      }
      if (stepNum < currentStep) {
        successNodeIds.push(nodeId);
      } else if (stepNum === currentStep) {
        activeNodeIds.push(nodeId);
      }
    }

    for (let i = 0; i < CH4_TRACE_EDGES.length; i += 1) {
      const edge = CH4_TRACE_EDGES[i];
      const edgeTargetStep = i + 2;
      if (breakMissingSig && edgeTargetStep === 5) {
        errorEdgeIds.push(edge.id);
      } else if (edgeTargetStep <= currentStep) {
        activeEdgeIds.push(edge.id);
      }
    }

    return {
      activeNodeIds,
      successNodeIds,
      errorNodeIds,
      activeEdgeIds,
      errorEdgeIds,
    };
  }, [currentStep, breakMissingSig]);

  const inspectorTitle = isShowingBrokenPacket
    ? activeScenario.brokenStep5.packetTitle
    : activeStepData.packetTitle;
  const inspectorSummary = isShowingBrokenPacket
    ? activeScenario.brokenStep5.summary
    : activeStepData.summary;
  const inspectorJson = useMemo(() => {
    const payload = isShowingBrokenPacket
      ? activeScenario.brokenStep5.packet
      : activeStepData.packet;
    return JSON.stringify(payload, null, 2);
  }, [isShowingBrokenPacket, activeScenario.brokenStep5.packet, activeStepData.packet]);

  return (
    <div className="space-y-5">
      {/* Top Scenario Picker + Mode Badge */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-mono text-base font-bold text-fg">
              互動實驗 4：節點追蹤動畫沙盒
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-fg-muted">
              切換三種工具模式，逐步播放或點擊節點檢查 6 階段 Request / Response JSON 封包流向。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ModeBadge mode={runMode} />
            {activeLiveForScenario && (
              <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                <CheckCircle size={13} weight="fill" aria-hidden="true" />
                Live 資料（{activeLiveForScenario.roundTrips} 輪 / {activeLiveForScenario.totalLatencyMs} ms）
              </span>
            )}
          </div>
        </div>

        {/* Scenario buttons */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {CH4_SCENARIOS.map((sc) => {
            const Icon = getScenarioIcon(sc.toolKind);
            const isActive = sc.id === activeScenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(sc.id)}
                aria-pressed={isActive}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                  isActive
                    ? 'border-accent bg-accent/10'
                    : 'border-border bg-muted/40 hover:border-info/50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold ${
                      isActive ? 'text-accent' : 'text-fg'
                    }`}
                  >
                    <Icon size={15} weight="duotone" aria-hidden="true" />
                    {sc.shortTitle}
                  </span>
                  <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
                    {sc.roundTrips} 輪
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-fg-muted">{sc.title}</p>
              </button>
            );
          })}
        </div>

        {/* Active Scenario Prompt + Live Mode Action */}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border/80 bg-surface/70 p-3.5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-info/35 bg-info/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-info">
                {activeScenario.badge}
              </span>
              <span className="text-[11px] text-fg-muted">{activeScenario.roundTripNote}</span>
            </div>
            <p className="text-xs font-medium leading-relaxed text-fg">
              Prompt：「{activeScenario.prompt}」
            </p>
          </div>

          {runMode === 'live' && hasApiKey ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {activeLiveForScenario && (
                <button
                  type="button"
                  onClick={() => {
                    setLiveResult(null);
                    setLiveError(null);
                    setCurrentStep(1);
                  }}
                  className="rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-fg-muted hover:text-fg"
                >
                  切回 Mock 範例
                </button>
              )}
              <button
                type="button"
                disabled={isRunningLive}
                onClick={runLiveTrace}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <Lightning size={14} weight="fill" aria-hidden="true" />
                <span>
                  {isRunningLive
                    ? 'Live 執行中…'
                    : `執行 Live 追蹤（${activeScenario.roundTrips === 2 ? '2 次往返' : '1 次往返'}）`}
                </span>
              </button>
            </div>
          ) : (
            <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-2 text-[11px] text-fg-muted">
              <Info size={14} className="text-info" aria-hidden="true" />
              <span>設定 API Key 並切至 Live 模式可實跑真實封包</span>
            </div>
          )}
        </div>

        {/* Explicit round-trip billing/latency note in Live Mode */}
        {runMode === 'live' && hasApiKey && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-warning/35 bg-warning/10 px-3.5 py-2.5 text-xs leading-relaxed text-fg">
            <Info size={15} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
            <span>
              <strong className="font-mono text-warning">Live 往返次數提醒：</strong>
              Function Calling（<code className="rounded bg-bg/60 px-1">fx-compound</code>）需要{' '}
              <strong>2 次 API 往返</strong>（若模型分段呼叫工具則可能更多），因此延遲與輸入 Token 會高於單輪；
              Google Search Grounding 與 Code Execution 皆由 Google 雲端內部執行，只需{' '}
              <strong>1 次 API 往返</strong>。
            </span>
          </div>
        )}

        {liveError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-xs leading-relaxed text-fg"
          >
            <WarningOctagon size={16} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
            <span>{liveError}</span>
          </div>
        )}
      </div>

      {/* 6-Node FlowDiagram + Playback Toolbar */}
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStep <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-fg transition-colors hover:border-info/50 disabled:opacity-45"
            >
              <CaretLeft size={14} weight="bold" aria-hidden="true" />
              <span>上一步</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={currentStep >= 6}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-fg transition-colors hover:border-info/50 disabled:opacity-45"
            >
              <span>下一步</span>
              <CaretRight size={14} weight="bold" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 rounded-lg bg-info px-3 py-1.5 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
            >
              {isPlaying ? (
                <>
                  <Pause size={14} weight="fill" aria-hidden="true" />
                  <span>暫停</span>
                </>
              ) : (
                <>
                  <Play size={14} weight="fill" aria-hidden="true" />
                  <span>自動播放</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-fg transition-colors hover:border-accent/50"
            >
              <ArrowsClockwise size={14} aria-hidden="true" />
              <span>重播</span>
            </button>

            <div className="ml-1 inline-flex overflow-hidden rounded-lg border border-border bg-surface p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSpeed('slow')}
                aria-pressed={speed === 'slow'}
                className={`rounded-md px-2.5 py-1 font-mono font-medium transition-colors ${
                  speed === 'slow' ? 'bg-accent text-on-accent' : 'text-fg-muted hover:text-fg'
                }`}
              >
                慢動作 0.8x
              </button>
              <button
                type="button"
                onClick={() => setSpeed('normal')}
                aria-pressed={speed === 'normal'}
                className={`rounded-md px-2.5 py-1 font-mono font-medium transition-colors ${
                  speed === 'normal' ? 'bg-accent text-on-accent' : 'text-fg-muted hover:text-fg'
                }`}
              >
                標準 1.5x
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-border bg-muted px-3 py-1 font-mono text-xs font-semibold text-fg">
              Step {currentStep} / 6
            </span>
          </div>
        </div>

        <FlowDiagram
          nodes={CH4_TRACE_NODES}
          edges={CH4_TRACE_EDGES}
          activeNodeIds={diagramState.activeNodeIds}
          successNodeIds={diagramState.successNodeIds}
          errorNodeIds={diagramState.errorNodeIds}
          activeEdgeIds={diagramState.activeEdgeIds}
          errorEdgeIds={diagramState.errorEdgeIds}
          selectedNodeId={activeStepData.nodeId}
          onNodeClick={handleNodeClick}
          viewBoxWidth={1028}
          viewBoxHeight={164}
          title={`${activeScenario.shortTitle} 6 節點工具追蹤圖`}
          caption={
            reducedMotion
              ? '已偵測 reduced-motion 偏好，自動播放已改採穩定節奏切換並降低閃爍。點擊任一節點可直接跳轉檢視封包。'
              : '點擊或按 Enter 選取任一節點可直接跳轉檢視該步驟 JSON 封包；開啟下方 Break-it 開關可觀察 Step 5 錯誤高亮。'
          }
        />

        {/* Step progress strip */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {steps.map((s) => {
            const isActive = s.stepNumber === currentStep;
            const isBroken = breakMissingSig && s.stepNumber === 5;
            return (
              <button
                key={s.stepNumber}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentStep(s.stepNumber);
                }}
                className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  isBroken
                    ? 'border-danger bg-danger/15 text-danger'
                    : isActive
                      ? 'border-info bg-info/15 text-fg'
                      : s.stepNumber < currentStep
                        ? 'border-accent/40 bg-accent/10 text-fg'
                        : 'border-border bg-muted/40 text-fg-muted hover:border-info/40'
                }`}
              >
                <div className="font-mono text-[10px] font-semibold">
                  Step {s.stepNumber}
                </div>
                <div className="mt-0.5 truncate text-[11px] font-medium">{s.phaseLabel}</div>
              </button>
            );
          })}
        </div>

        <BreakItToggle
          checked={breakMissingSig}
          onChange={handleBreakToggle}
          label="故意搞壞：漏傳 rawModelContent / thoughtSignature"
          description={activeScenario.breakItContextNote}
          consequence="Step 5 節點轉紅：Gemini API 因遺失 thought_signature 驗證資訊，退回 400 INVALID_ARGUMENT / MISSING_THOUGHT_SIGNATURE。"
        />
      </div>

      {/* Step JSON Packet Inspector */}
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <BracketsCurly
                size={18}
                weight="duotone"
                className={isShowingBrokenPacket ? 'text-danger' : 'text-info'}
                aria-hidden="true"
              />
              <span
                className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  isShowingBrokenPacket
                    ? 'border-danger/40 bg-danger/15 text-danger'
                    : 'border-info/35 bg-info/10 text-info'
                }`}
              >
                {isShowingBrokenPacket ? '400 DIAGNOSTIC' : activeStepData.directionBadge}
              </span>
              <h4 className="font-mono text-sm font-bold text-fg">
                Step {activeStepData.stepNumber}：{activeStepData.title}
              </h4>
            </div>
            <p className="text-xs leading-relaxed text-fg-muted">{inspectorSummary}</p>
          </div>

          {breakMissingSig && currentStep !== 5 && (
            <button
              type="button"
              onClick={() => setCurrentStep(5)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-danger/50 bg-danger/15 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/25"
            >
              <WarningOctagon size={14} weight="fill" aria-hidden="true" />
              <span>跳至 Step 5 檢視 400 錯誤</span>
            </button>
          )}
        </div>

        <CodeSnippetBox
          title={inspectorTitle}
          code={inspectorJson}
          language="json"
          verifiedSdk={false}
        />

        {/* Optional Code Preview (for Code Execution) */}
        {!isShowingBrokenPacket && activeStepData.codePreview && (
          <CodeSnippetBox
            title="sandbox_script.py（沙盒執行腳本）"
            code={activeStepData.codePreview}
            language="python"
            verifiedSdk={false}
          />
        )}

        {/* Optional Stdout Summary */}
        {!isShowingBrokenPacket && activeStepData.stdout && (
          <div className="rounded-xl border border-accent/35 bg-surface/80 p-4">
            <div className="mb-2 flex items-center gap-2 font-mono text-xs font-semibold text-accent">
              <Terminal size={15} weight="duotone" aria-hidden="true" />
              <span>執行輸出摘要（stdout）</span>
            </div>
            <pre className="custom-scroll overflow-x-auto rounded-lg border border-border bg-bg/80 p-3 font-mono text-xs leading-relaxed text-fg">
              {activeStepData.stdout}
            </pre>
          </div>
        )}

        {/* Optional Grounding Sources */}
        {!isShowingBrokenPacket &&
          ((activeStepData.groundingQueries && activeStepData.groundingQueries.length > 0) ||
            (activeStepData.groundingChunks && activeStepData.groundingChunks.length > 0)) && (
            <div className="rounded-xl border border-info/35 bg-info/10 p-4 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-info">
                <Globe size={15} weight="duotone" aria-hidden="true" />
                <span>Grounding Metadata 引用查證</span>
              </div>

              {activeStepData.groundingQueries && activeStepData.groundingQueries.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-medium text-fg-muted">webSearchQueries：</div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeStepData.groundingQueries.map((q, idx) => (
                      <code
                        key={idx}
                        className="rounded border border-border bg-bg/80 px-2 py-0.5 font-mono text-[11px] text-fg"
                      >
                        {q}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {activeStepData.groundingChunks && activeStepData.groundingChunks.length > 0 && (
                <ul className="space-y-1.5">
                  {activeStepData.groundingChunks.map((chunk, idx) => {
                    const safeHref = isSafeExternalUrl(chunk.web?.uri);
                    const label = chunk.web?.title || chunk.web?.uri || `來源 ${idx + 1}`;
                    return (
                      <li
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-3 py-2 text-xs"
                      >
                        <span className="truncate text-fg">{label}</span>
                        {safeHref && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-medium text-info hover:underline"
                          >
                            <span>查證連結</span>
                            <ArrowSquareOut size={12} aria-hidden="true" />
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
      </div>

      {/* Dynamic Python SDK Code matching active scenario */}
      <CodeSnippetBox
        title={activeScenario.pythonTitle}
        code={activeScenario.pythonSnippet}
        language="python"
        verifiedSdk
      />
    </div>
  );
}
