import {
  ArrowCounterClockwise,
  Brain,
  CaretDown,
  CaretUp,
  ChatTeardropText,
  Clock,
  Coins,
  HardDrives,
  Info,
  MagnifyingGlass,
  Play,
  SlidersHorizontal,
  Snowflake,
  Stop,
  Train,
  Warning,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BreakItToggle } from '../../components/common/BreakItToggle';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { ColabGuideCard } from '../../components/common/ColabGuideCard';
import { FlowDiagram } from '../../components/common/FlowDiagram';
import { ModeBadge } from '../../components/common/ModeBadge';
import { generateGeminiContent } from '../../services/geminiClient';
import { useAppStore } from '../../store/AppStoreContext';
import type { FlowEdge, FlowNode } from '../../types/flow';
import type { Ch2ParamsConfig } from '../../types/state';
import {
  DETECTIVE_CASES,
  buildCh2PythonSnippet,
  computeDiagnosticScores,
  getCaseById,
  getEffectiveParams,
  simulateDetectiveInterrogation,
  type DetectiveCaseId,
  type InterrogationResult,
} from './ch2MockEngine';

const DEFAULT_CH2_PARAMS: Ch2ParamsConfig = {
  model: 'gemini-2.5-flash',
  temperature: 0.4,
  topP: 0.9,
  maxOutputTokens: 1024,
  thinkingBudget: 1024,
  breakNoSystem: false,
  breakHighTemp: false,
};

const CASE_ICONS: Record<DetectiveCaseId, typeof Train> = {
  'hsr-timing': Train,
  'server-access': HardDrives,
  'cold-chain': Snowflake,
};

export function DetectiveInterrogationLab() {
  const { state, updateLabConfig, apiKey, hasApiKey, runMode } = useAppStore();
  const params = state.labConfigs.ch2Params;

  const [selectedCaseId, setSelectedCaseId] = useState<DetectiveCaseId>('hsr-timing');
  const [customQuestion, setCustomQuestion] = useState('');
  const [showThoughts, setShowThoughts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [result, setResult] = useState<InterrogationResult>(() =>
    simulateDetectiveInterrogation(getCaseById('hsr-timing'), '', params)
  );
  const abortRef = useRef<AbortController | null>(null);

  const activeCase = useMemo(() => getCaseById(selectedCaseId), [selectedCaseId]);
  const effective = useMemo(() => getEffectiveParams(params), [params]);

  const isLiveReady = runMode === 'live' && hasApiKey;

  const updateParams = (patch: Partial<Ch2ParamsConfig>) => {
    updateLabConfig('ch2Params', {
      ...params,
      ...patch,
    });
  };

  // In Mock Mode, immediately reflect slider/toggle/case changes in the causal dashboard
  useEffect(() => {
    if (isLiveReady && result.source === 'live') {
      return;
    }
    if (!isLiveReady) {
      setLiveError(null);
      setResult(simulateDetectiveInterrogation(activeCase, customQuestion, params));
    }
  }, [activeCase, customQuestion, isLiveReady, params, result.source]);

  // Cancel any in-flight request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleRunInterrogation = async () => {
    setLiveError(null);
    const question = customQuestion.trim() || activeCase.defaultQuestion;

    if (!isLiveReady) {
      setResult(simulateDetectiveInterrogation(activeCase, question, params));
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    const promptText = [
      '物證清單：',
      ...activeCase.evidenceItems.map((item, idx) => `${idx + 1}. ${item}`),
      '',
      `偵訊問題：${question}`,
    ].join('\n');

    const outcome = await generateGeminiContent({
      apiKey,
      model: params.model,
      systemInstruction: effective.systemRemoved ? undefined : activeCase.systemInstruction,
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      temperature: effective.effectiveTemp,
      topP: effective.effectiveTopP,
      maxOutputTokens: effective.effectiveMaxTokens,
      thinkingConfig: {
        thinkingBudget: effective.effectiveThinkingBudget,
        includeThoughts: effective.effectiveThinkingBudget > 0,
      },
      signal: controller.signal,
    });

    setLoading(false);

    if (!outcome.ok) {
      setLiveError(outcome.error);
      return;
    }

    const finishReason = outcome.finishReason ?? 'STOP';
    const truncated = finishReason === 'MAX_TOKENS' || effective.effectiveMaxTokens < 256;
    const { rigorScore, hallucinationRisk, anomalies } = computeDiagnosticScores(
      params,
      finishReason
    );

    const promptTokenCount = outcome.usageMetadata?.promptTokenCount ?? 0;
    const thoughtsTokenCount = outcome.usageMetadata?.thoughtsTokenCount ?? 0;
    const candidatesTokenCount = outcome.usageMetadata?.candidatesTokenCount ?? 0;
    const totalTokenCount =
      outcome.usageMetadata?.totalTokenCount ??
      promptTokenCount + thoughtsTokenCount + candidatesTokenCount;

    setResult({
      source: 'live',
      caseId: activeCase.id,
      model: params.model,
      question,
      text: outcome.text || '（模型未回傳文字內容，可能是思考預算或 maxOutputTokens 耗盡。）',
      thoughtSummary: outcome.thoughtSummary,
      finishReason,
      truncated,
      usageMetadata: {
        promptTokenCount,
        thoughtsTokenCount,
        candidatesTokenCount,
        totalTokenCount,
      },
      latencyMs: outcome.latencyMs,
      rigorScore,
      hallucinationRisk,
      anomalies,
      effectiveTemp: effective.effectiveTemp,
      effectiveTopP: effective.effectiveTopP,
      effectiveMaxTokens: effective.effectiveMaxTokens,
      effectiveThinkingBudget: effective.effectiveThinkingBudget,
      systemRemoved: effective.systemRemoved,
    });
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setLoading(false);
  };

  const handleResetParams = () => {
    updateLabConfig('ch2Params', DEFAULT_CH2_PARAMS);
    setLiveError(null);
    if (!isLiveReady) {
      setResult(simulateDetectiveInterrogation(activeCase, customQuestion, DEFAULT_CH2_PARAMS));
    }
  };

  const isTempDanger = params.breakHighTemp || effective.effectiveTemp >= 1.5;
  const isTruncated =
    effective.effectiveMaxTokens < 256 ||
    (result.caseId === selectedCaseId && result.finishReason === 'MAX_TOKENS');

  // Flow diagram topology: System Instruction + Evidence → Thinking Engine → Sampling → NPC Testimony
  const flowNodes: FlowNode[] = useMemo(
    () => [
      {
        id: 'system',
        label: 'System + Evidence',
        sublabel: effective.systemRemoved ? '人設已拔除' : `${activeCase.evidenceItems.length} 項物證鎖定`,
        x: 20,
        y: 52,
        width: 175,
        height: 68,
        tone: 'info',
      },
      {
        id: 'thinking',
        label: 'Thinking Engine',
        sublabel:
          effective.effectiveThinkingBudget === 0
            ? 'budget = 0 (關閉)'
            : `budget = ${effective.effectiveThinkingBudget}`,
        x: 245,
        y: 52,
        width: 175,
        height: 68,
        tone: 'thinking',
      },
      {
        id: 'sampling',
        label: 'Sampling',
        sublabel: `T=${effective.effectiveTemp.toFixed(1)} · P=${effective.effectiveTopP.toFixed(2)}`,
        x: 470,
        y: 52,
        width: 175,
        height: 68,
        tone: 'default',
      },
      {
        id: 'output',
        label: 'NPC Testimony',
        sublabel: isTruncated
          ? 'MAX_TOKENS 截斷'
          : `max=${effective.effectiveMaxTokens}`,
        x: 695,
        y: 52,
        width: 165,
        height: 68,
        tone: 'accent',
      },
    ],
    [
      activeCase.evidenceItems.length,
      effective.effectiveMaxTokens,
      effective.effectiveTemp,
      effective.effectiveThinkingBudget,
      effective.effectiveTopP,
      effective.systemRemoved,
      isTruncated,
    ]
  );

  const flowEdges: FlowEdge[] = useMemo(
    () => [
      { id: 'e-sys-think', from: 'system', to: 'thinking', label: '約束' },
      { id: 'e-think-samp', from: 'thinking', to: 'sampling', label: 'logits' },
      { id: 'e-samp-out', from: 'sampling', to: 'output', label: 'tokens' },
    ],
    []
  );

  const errorNodeIds = [
    ...(effective.systemRemoved ? ['system'] : []),
    ...(isTempDanger ? ['sampling'] : []),
    ...(isTruncated ? ['output'] : []),
  ];
  const warningNodeIds = [
    ...(effective.effectiveThinkingBudget === 0 ? ['thinking'] : []),
    ...(!isTempDanger && effective.effectiveTemp >= 0.9 ? ['sampling'] : []),
  ];
  const errorEdgeIds = [
    ...(effective.systemRemoved ? ['e-sys-think'] : []),
    ...(isTempDanger ? ['e-think-samp', 'e-samp-out'] : []),
    ...(isTruncated ? ['e-samp-out'] : []),
  ];
  const activeNodeIds = ['system', 'thinking', 'sampling', 'output'].filter(
    (id) => !errorNodeIds.includes(id) && !warningNodeIds.includes(id)
  );
  const activeEdgeIds = ['e-sys-think', 'e-think-samp', 'e-samp-out'].filter(
    (id) => !errorEdgeIds.includes(id)
  );

  const pythonSnippet = useMemo(
    () => buildCh2PythonSnippet(activeCase, customQuestion, params),
    [activeCase, customQuestion, params]
  );

  const rigorBarTone =
    result.rigorScore >= 70
      ? 'bg-accent'
      : result.rigorScore >= 45
        ? 'bg-warning'
        : 'bg-danger';

  const riskBarTone =
    result.hallucinationRisk <= 25
      ? 'bg-accent'
      : result.hallucinationRisk <= 55
        ? 'bg-warning'
        : 'bg-danger';

  return (
    <div className="space-y-6">
      {/* Lab header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-thinking/40 bg-thinking/10 text-thinking">
            <SlidersHorizontal size={20} weight="duotone" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-mono text-base font-bold text-fg">
              因果參數儀表板 ＋ AI 偵探審訊室
            </h3>
            <p className="text-xs text-fg-muted">
              {isLiveReady
                ? '目前為 Live 實測模式：調整參數後按下「發起審訊」將直接呼叫 Gemini REST API。'
                : '目前為離線模擬模式：拖動滑桿或切換故障開關，即可即時觀察因果變化。'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <ModeBadge mode={runMode} />
          <button
            type="button"
            onClick={handleResetParams}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-fg-muted transition-colors hover:border-info/50 hover:text-fg"
          >
            <ArrowCounterClockwise size={14} aria-hidden="true" />
            <span>重設參數</span>
          </button>
        </div>
      </div>

      {/* Main Split Dashboard */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* LEFT: Control Panel */}
        <section
          aria-label="模型參數與故障注入控制面板"
          className="space-y-4 rounded-2xl border border-border bg-card p-5 xl:col-span-5"
        >
          {/* Model Selector */}
          <div className="space-y-2">
            <label
              htmlFor="ch2-model-select"
              className="flex items-center justify-between text-xs font-semibold text-fg"
            >
              <span>模型選擇（Gemini 2.5 穩定版）</span>
              <span className="font-mono text-[11px] font-normal text-fg-muted">
                thinking_budget
              </span>
            </label>
            <select
              id="ch2-model-select"
              value={params.model}
              onChange={(e) => updateParams({ model: e.target.value })}
              className="w-full rounded-xl border border-border bg-muted px-3.5 py-2.5 font-mono text-xs text-fg focus:border-info focus:outline-none"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash（預設・快速高性價比）</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro（複雜推理・高延遲高成本）</option>
            </select>
            <p className="flex items-start gap-1.5 rounded-lg border border-info/25 bg-info/5 px-2.5 py-2 text-[11px] leading-relaxed text-fg-muted">
              <Info size={14} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
              <span>
                Gemini 3.x 對照提醒：3.x 系列已改採{' '}
                <code className="font-mono text-info">thinking_level=&quot;LOW&quot; | &quot;MEDIUM&quot; | &quot;HIGH&quot;</code>
                ，本實驗室以支援精細數值的 2.5 穩定版進行實測。
              </span>
            </p>
          </div>

          {/* Sliders */}
          <div className="space-y-4 border-t border-border/70 pt-4">
            {/* Temperature */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="ch2-temp-slider" className="font-mono font-semibold text-fg">
                  temperature
                </label>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                    isTempDanger
                      ? 'border-danger/50 bg-danger/15 text-danger'
                      : effective.effectiveTemp >= 0.9
                        ? 'border-warning/50 bg-warning/15 text-warning'
                        : 'border-accent/40 bg-accent/10 text-accent'
                  }`}
                >
                  {effective.effectiveTemp.toFixed(1)}
                  {params.breakHighTemp ? '（已強制覆寫）' : ''}
                </span>
              </div>
              <input
                id="ch2-temp-slider"
                type="range"
                min={0}
                max={2.0}
                step={0.1}
                disabled={params.breakHighTemp}
                value={effective.effectiveTemp}
                onChange={(e) => updateParams({ temperature: Number(e.target.value) })}
                className="w-full accent-[var(--color-info)] disabled:opacity-50"
              />
              <div className="flex justify-between font-mono text-[10px] text-fg-muted">
                <span>0.0（收斂嚴謹）</span>
                <span>0.7（平衡）</span>
                <span>2.0（極高熵值）</span>
              </div>
            </div>

            {/* Top-P */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="ch2-topp-slider" className="font-mono font-semibold text-fg">
                  top_p
                </label>
                <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-fg">
                  {effective.effectiveTopP.toFixed(2)}
                </span>
              </div>
              <input
                id="ch2-topp-slider"
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={effective.effectiveTopP}
                onChange={(e) => updateParams({ topP: Number(e.target.value) })}
                className="w-full accent-[var(--color-info)]"
              />
              <div className="flex justify-between font-mono text-[10px] text-fg-muted">
                <span>0.10（只留核心詞）</span>
                <span>0.90（建議）</span>
                <span>1.00（不裁剪）</span>
              </div>
            </div>

            {/* Max Output Tokens */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="ch2-max-tokens-slider" className="font-mono font-semibold text-fg">
                  max_output_tokens
                </label>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                    effective.effectiveMaxTokens < 256
                      ? 'border-danger/50 bg-danger/15 text-danger'
                      : 'border-border bg-muted text-fg'
                  }`}
                >
                  {effective.effectiveMaxTokens}
                  {effective.effectiveMaxTokens < 256 ? '（截斷風險）' : ''}
                </span>
              </div>
              <input
                id="ch2-max-tokens-slider"
                type="range"
                min={128}
                max={4096}
                step={64}
                value={effective.effectiveMaxTokens}
                onChange={(e) => updateParams({ maxOutputTokens: Number(e.target.value) })}
                className="w-full accent-[var(--color-info)]"
              />
              <div className="flex justify-between font-mono text-[10px] text-fg-muted">
                <span>128（極短・易截斷）</span>
                <span>1024</span>
                <span>4096</span>
              </div>
            </div>

            {/* Thinking Budget */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="ch2-thinking-slider" className="font-mono font-semibold text-fg">
                  thinking_budget
                </label>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                    effective.effectiveThinkingBudget === 0
                      ? 'border-warning/50 bg-warning/15 text-warning'
                      : 'border-thinking/45 bg-thinking/15 text-thinking'
                  }`}
                >
                  {effective.effectiveThinkingBudget === 0
                    ? '0（已關閉推理）'
                    : `${effective.effectiveThinkingBudget} tokens`}
                </span>
              </div>
              <input
                id="ch2-thinking-slider"
                type="range"
                min={0}
                max={8192}
                step={256}
                value={effective.effectiveThinkingBudget}
                onChange={(e) => updateParams({ thinkingBudget: Number(e.target.value) })}
                className="w-full accent-[var(--color-thinking)]"
              />
              <div className="flex justify-between font-mono text-[10px] text-fg-muted">
                <span>0（關閉）</span>
                <span>1024（預設）</span>
                <span>8192（深度推理）</span>
              </div>
            </div>
          </div>

          {/* Break-it Toggles */}
          <div className="space-y-3 border-t border-border/70 pt-4">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-fg-muted uppercase">
              故障注入實驗（Break-it Toggles）
            </p>
            <BreakItToggle
              checked={params.breakHighTemp}
              onChange={(next) => updateParams({ breakHighTemp: next })}
              label="故意搞壞：Temperature 拉滿 2.0"
              description="無視滑桿設定，將取樣溫度強制鎖定為 2.0，放大低機率詞彙的抽樣機會。"
              consequence="logits 分佈被高度平坦化，模型會偏離物證、編造雙胞胎或秘密通道等荒謬細節。"
            />
            <BreakItToggle
              checked={params.breakNoSystem}
              onChange={(next) => updateParams({ breakNoSystem: next })}
              label="故意搞壞：拔除 System Instruction"
              description="送出請求時完全移除 system_instruction，不提供偵探角色定位與防幻覺規範。"
              consequence="回答失去嚴謹條列格式與證據邊界，語氣會退化成隨性聊天甚至胡亂建議。"
            />
          </div>
        </section>

        {/* RIGHT: AI Detective Interrogation Room */}
        <section
          aria-label="AI 偵探審訊室"
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 xl:col-span-7"
        >
          {/* Case Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MagnifyingGlass size={18} weight="duotone" className="text-info" aria-hidden="true" />
                <h4 className="font-mono text-sm font-bold text-fg">選擇審訊案件卷宗</h4>
              </div>
              <span className="text-[11px] text-fg-muted">{activeCase.suspectLabel}</span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DETECTIVE_CASES.map((item) => {
                const Icon = CASE_ICONS[item.id];
                const selected = item.id === selectedCaseId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedCaseId(item.id);
                      setLiveError(null);
                    }}
                    aria-pressed={selected}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? 'border-info/60 bg-info/10 text-fg glow-info'
                        : 'border-border bg-muted/40 text-fg-muted hover:border-info/40 hover:text-fg'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <Icon
                        size={16}
                        weight={selected ? 'fill' : 'duotone'}
                        className={selected ? 'text-info' : 'text-fg-muted'}
                        aria-hidden="true"
                      />
                      <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
                        {item.badge}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-fg">{item.title}</span>
                    <span className="line-clamp-2 text-[11px] leading-snug text-fg-muted">
                      {item.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Evidence Box */}
          <div className="rounded-xl border border-border/80 bg-surface/60 p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-fg-muted uppercase">
                案件物證（{activeCase.location}）
              </span>
              {effective.systemRemoved ? (
                <span className="rounded border border-danger/45 bg-danger/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-danger">
                  system_instruction 已移除
                </span>
              ) : (
                <span className="rounded border border-accent/35 bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-medium text-accent">
                  嚴謹偵探規範生效中
                </span>
              )}
            </div>
            <ul className="space-y-1 text-xs leading-relaxed text-fg">
              {activeCase.evidenceItems.map((ev, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-0.5 font-mono text-[11px] font-semibold text-info">
                    #{idx + 1}
                  </span>
                  <span>{ev}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interrogation Input + Run Button */}
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder={`預設追問：${activeCase.defaultQuestion}`}
              aria-label="自訂審訊問題"
              className="min-w-0 flex-1 rounded-xl border border-border bg-muted px-3.5 py-2.5 text-xs text-fg placeholder:text-fg-muted/75 focus:border-info focus:outline-none"
            />
            {loading ? (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-danger/50 bg-danger/15 px-4 py-2.5 text-xs font-semibold text-danger transition-colors hover:bg-danger/25"
              >
                <Stop size={15} weight="fill" aria-hidden="true" />
                <span>中止請求</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunInterrogation}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-accent bg-accent px-4 py-2.5 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
              >
                <Play size={15} weight="fill" aria-hidden="true" />
                <span>{isLiveReady ? '發起審訊（Live）' : '發起審訊'}</span>
              </button>
            )}
          </div>

          {/* Live Error Banner */}
          {liveError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-danger/50 bg-danger/10 p-3.5 text-xs leading-relaxed text-fg"
            >
              <Warning size={18} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
              <div>
                <p className="font-semibold text-danger">Live API 呼叫失敗</p>
                <p className="mt-0.5 text-fg-muted">{liveError}</p>
              </div>
            </div>
          )}

          {/* Flow Diagram */}
          <FlowDiagram
            nodes={flowNodes}
            edges={flowEdges}
            activeNodeIds={activeNodeIds}
            activeEdgeIds={activeEdgeIds}
            errorNodeIds={errorNodeIds}
            errorEdgeIds={errorEdgeIds}
            warningNodeIds={warningNodeIds}
            viewBoxWidth={880}
            viewBoxHeight={172}
            title="審訊室推論管線資料流"
            caption="當 Break-it Toggle 觸發或 max_output_tokens < 256 造成截斷時，對應節點與連線會轉為紅色警示。"
          />

          {/* Meters + Usage Metadata */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-3 rounded-xl border border-border bg-surface/60 p-3.5">
              {/* Rigor Score */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-fg">邏輯嚴謹度</span>
                  <span className="font-mono font-bold text-fg">{result.rigorScore}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${rigorBarTone}`}
                    style={{ width: `${result.rigorScore}%` }}
                  />
                </div>
              </div>
              {/* Hallucination Risk */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-fg">幻覺風險</span>
                  <span className="font-mono font-bold text-fg">{result.hallucinationRisk}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${riskBarTone}`}
                    style={{ width: `${result.hallucinationRisk}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Token Usage & Latency */}
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-surface/60 p-3.5 text-xs">
              <div className="rounded-lg bg-muted/70 px-2.5 py-2">
                <span className="block font-mono text-[10px] text-fg-muted">prompt</span>
                <span className="font-mono text-sm font-bold text-fg">
                  {result.usageMetadata.promptTokenCount.toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg bg-thinking/10 px-2.5 py-2">
                <span className="block font-mono text-[10px] text-thinking">thoughts</span>
                <span className="font-mono text-sm font-bold text-thinking">
                  {result.usageMetadata.thoughtsTokenCount.toLocaleString()}
                </span>
              </div>
              <div className="rounded-lg bg-muted/70 px-2.5 py-2">
                <span className="block font-mono text-[10px] text-fg-muted">output</span>
                <span className="font-mono text-sm font-bold text-fg">
                  {result.usageMetadata.candidatesTokenCount.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col justify-between rounded-lg bg-muted/70 px-2.5 py-2">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-fg-muted">
                  <Clock size={11} aria-hidden="true" />
                  latency
                </span>
                <span className="font-mono text-sm font-bold text-info">
                  {result.latencyMs.toLocaleString()} ms
                </span>
              </div>
            </div>
          </div>

          {/* Anomaly Pills */}
          {result.anomalies.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {result.anomalies.map((flag, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 text-[11px] font-medium text-warning"
                >
                  <Warning size={12} weight="fill" aria-hidden="true" />
                  {flag}
                </span>
              ))}
            </div>
          )}

          {/* Expandable Thought Summary */}
          <div className="overflow-hidden rounded-xl border border-thinking/35 bg-thinking/5">
            <button
              type="button"
              onClick={() => setShowThoughts((v) => !v)}
              aria-expanded={showThoughts}
              className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-thinking/10"
            >
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-thinking">
                <Brain size={16} weight="duotone" aria-hidden="true" />
                <span>Thought Summary（思考摘要）</span>
                <span className="rounded bg-thinking/15 px-1.5 py-0.5 text-[10px]">
                  {result.usageMetadata.thoughtsTokenCount} tokens
                </span>
              </span>
              {showThoughts ? (
                <CaretUp size={15} className="text-thinking" aria-hidden="true" />
              ) : (
                <CaretDown size={15} className="text-thinking" aria-hidden="true" />
              )}
            </button>
            {showThoughts && (
              <div className="border-t border-thinking/25 bg-bg/50 px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap text-fg">
                {result.effectiveThinkingBudget === 0 ? (
                  <span className="font-mono text-fg-muted">
                    思考預算設為 0（已關閉推理）
                  </span>
                ) : result.thoughtSummary ? (
                  <span className="text-fg">{result.thoughtSummary}</span>
                ) : (
                  <span className="font-mono text-fg-muted">
                    本次回應未包含獨立 thought summary（可能因問題過於簡短或 API 僅回傳最終回答）。
                  </span>
                )}
              </div>
            )}
          </div>

          {/* NPC Testimony Output */}
          <div
            className={`rounded-xl border p-4 ${
              result.truncated || isTempDanger || effective.systemRemoved
                ? 'border-danger/45 bg-danger/5'
                : 'border-accent/35 bg-surface/80'
            }`}
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-fg">
                <ChatTeardropText size={16} weight="duotone" className="text-accent" aria-hidden="true" />
                <span>NPC 證詞回應（{result.source === 'live' ? '真實 API' : '模擬輸出'}）</span>
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px]">
                <span className="inline-flex items-center gap-1 rounded border border-border bg-muted px-2 py-0.5 text-fg-muted">
                  <Coins size={11} aria-hidden="true" />
                  total: {result.usageMetadata.totalTokenCount}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 font-semibold ${
                    result.finishReason === 'MAX_TOKENS' || result.truncated
                      ? 'border-danger/50 bg-danger/15 text-danger'
                      : 'border-accent/35 bg-accent/10 text-accent'
                  }`}
                >
                  finishReason: {result.finishReason}
                </span>
              </div>
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-fg">{result.text}</p>
            {result.truncated && (
              <p className="mt-2.5 rounded-lg border border-danger/35 bg-danger/10 px-3 py-1.5 text-[11px] font-medium text-danger">
                回應因 max_output_tokens（{effective.effectiveMaxTokens}）過小而被提前截斷；在正式環境這將導致 JSON 語法破損或結論缺失。
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Live-updating Python SDK Snippet */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="font-mono text-xs font-semibold tracking-wider text-fg-muted uppercase">
            即時同步 Python 程式碼（同步滑桿與故障開關）
          </h4>
        </div>
        <CodeSnippetBox
          title={`ch2_${activeCase.id.replace('-', '_')}_interrogation.py`}
          code={pythonSnippet}
          language="python"
          verifiedSdk
        />
      </div>

      {/* Google AI Studio Side-by-Side Comparison Card */}
      <ColabGuideCard
        title="在 Google AI Studio 並排實測取樣參數"
        description="將上方案件卷宗複製到 AI Studio 的 Compare Mode，開啟兩個面板並排比較不同 temperature 與 thinking_budget 對長篇推理的真實影響。"
        showAiStudioLink
        steps={[
          '開啟 Google AI Studio，將模型切換至 Gemini 2.5 Flash 或 Gemini 2.5 Pro。',
          '於左側 System Instructions 貼入偵探規範，在右側「Run settings」展開 Thinking 模式。',
          '啟用 Compare Mode：左視窗設定 temperature=0.2、右視窗設為 1.8，輸入相同物證觀察幻覺差異。',
          '比對 token 計費明細中的 Thinking tokens 數量，評估是否需要調降 thinking_budget 以換取更低延遲。',
        ]}
      />
    </div>
  );
}
