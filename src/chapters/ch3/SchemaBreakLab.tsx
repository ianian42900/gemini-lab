import {
  ArrowCounterClockwise,
  CheckCircle,
  Code,
  Database,
  FileCode,
  FilePdf,
  FileText,
  Flask,
  Image as ImageIcon,
  Play,
  ShieldCheck,
  SpinnerGap,
  Table,
  WarningCircle,
  XCircle,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BreakItToggle } from '../../components/common/BreakItToggle';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { CompareViewport } from '../../components/common/CompareViewport';
import { ModeBadge } from '../../components/common/ModeBadge';
import { DEFAULT_LIVE_MODEL, GEMINI_MODELS } from '../../config/models';
import { generateGeminiContent } from '../../services/geminiClient';
import { useAppStore } from '../../store/AppStoreContext';
import {
  CH3_PRESETS,
  buildCh3PythonSnippet,
  validateAgainstPresetSchema,
  type Ch3InputChannel,
  type Ch3Mode,
  type Ch3PresetId,
} from './ch3Templates';

const LIVE_MODELS = GEMINI_MODELS.filter((m) => m.supportsLiveBrowser);

const CHANNEL_OPTIONS: Array<{
  id: Ch3InputChannel;
  label: string;
  hint: string;
  icon: typeof FileText;
}> = [
  { id: 'text_only', label: '純文字輸入', hint: 'OCR / 逐字稿', icon: FileText },
  { id: 'inline_bytes', label: 'Part.from_bytes', hint: 'Inline < 20 MB', icon: ImageIcon },
  { id: 'files_api', label: 'client.files.upload', hint: 'Files API ≤ 2 GB', icon: FilePdf },
];

interface LiveSnapshot {
  presetId: Ch3PresetId;
  mode: Ch3Mode;
  modelId: string;
  rawText: string;
  latencyMs: number;
  promptTokens?: number;
  outputTokens?: number;
}

export function SchemaBreakLab() {
  const { state, updateLabConfig, runMode, hasApiKey, apiKey } = useAppStore();
  const mode = state.labConfigs.ch3Mode;
  const isPromptOnly = mode === 'prompt_only';

  const [presetId, setPresetId] = useState<Ch3PresetId>('invoice_ocr');
  const [modelId, setModelId] = useState<string>(DEFAULT_LIVE_MODEL);
  const [codeChannel, setCodeChannel] = useState<Ch3InputChannel>('inline_bytes');
  const [isRunning, setIsRunning] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [liveSnapshot, setLiveSnapshot] = useState<LiveSnapshot | null>(null);
  const [lastMockRunAt, setLastMockRunAt] = useState<number | null>(null);
  const [pulseCount, setPulseCount] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const preset = useMemo(
    () => CH3_PRESETS.find((p) => p.id === presetId) ?? CH3_PRESETS[0],
    [presetId]
  );

  // Clean up any in-flight live request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSelectPreset = (nextId: Ch3PresetId) => {
    abortRef.current?.abort();
    setIsRunning(false);
    setApiError(null);
    setPresetId(nextId);
    const nextPreset = CH3_PRESETS.find((p) => p.id === nextId);
    if (nextPreset) {
      setCodeChannel(nextPreset.recommendedChannel);
    }
  };

  const handleSetMode = (nextMode: Ch3Mode) => {
    abortRef.current?.abort();
    setIsRunning(false);
    setApiError(null);
    updateLabConfig('ch3Mode', nextMode);
  };

  const activeLiveMatches =
    liveSnapshot !== null &&
    liveSnapshot.presetId === preset.id &&
    liveSnapshot.mode === mode;

  const activeRawOutput = activeLiveMatches
    ? liveSnapshot.rawText
    : isPromptOnly
      ? preset.brokenOutput
      : preset.lockedOutput;

  // Run REAL browser JSON.parse() + schema field-type validator
  const validation = useMemo(
    () => validateAgainstPresetSchema(activeRawOutput, preset),
    [activeRawOutput, preset]
  );

  const generatedPython = useMemo(
    () =>
      buildCh3PythonSnippet({
        preset,
        mode,
        channel: codeChannel,
        modelId,
      }),
    [preset, mode, codeChannel, modelId]
  );

  const handleRunExperiment = async () => {
    setApiError(null);

    if (runMode === 'live' && hasApiKey) {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsRunning(true);

      const userPrompt = isPromptOnly
        ? `${preset.promptOnlyInstruction}\n\n原始資料：\n${preset.dirtyInput}`
        : `${preset.schemaInstruction}\n\n原始資料：\n${preset.dirtyInput}`;

      const outcome = await generateGeminiContent({
        apiKey,
        model: modelId,
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        temperature: isPromptOnly ? 0.4 : 0.0,
        maxOutputTokens: 1024,
        ...(isPromptOnly
          ? {}
          : {
              responseMimeType: 'application/json',
              responseSchema: preset.apiResponseSchema,
            }),
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;
      setIsRunning(false);

      if (!outcome.ok) {
        setApiError(outcome.error);
        return;
      }

      setLiveSnapshot({
        presetId: preset.id,
        mode,
        modelId,
        rawText: outcome.text,
        latencyMs: outcome.latencyMs,
        promptTokens: outcome.usageMetadata?.promptTokenCount,
        outputTokens: outcome.usageMetadata?.candidatesTokenCount,
      });
      setPulseCount((c) => c + 1);
      return;
    }

    // Mock mode: re-run real browser validator with a quick visual feedback pulse
    setIsRunning(true);
    setLiveSnapshot(null);
    window.setTimeout(() => {
      setIsRunning(false);
      setLastMockRunAt(Date.now());
      setPulseCount((c) => c + 1);
    }, 180);
  };

  const handleResetToMockSample = () => {
    abortRef.current?.abort();
    setIsRunning(false);
    setApiError(null);
    setLiveSnapshot(null);
  };

  const formatCellValue = (value: unknown) => {
    if (typeof value === 'boolean') {
      return (
        <span
          className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
            value
              ? 'border-accent/40 bg-accent/15 text-accent'
              : 'border-border bg-muted text-fg-muted'
          }`}
        >
          {value ? 'true' : 'false'}
        </span>
      );
    }
    if (Array.isArray(value)) {
      return (
        <div className="flex flex-wrap gap-1">
          {value.map((item, idx) => (
            <span
              key={idx}
              className="rounded border border-info/30 bg-info/10 px-1.5 py-0.5 text-[11px] text-fg"
            >
              {String(item)}
            </span>
          ))}
        </div>
      );
    }
    if (typeof value === 'number') {
      return <span className="font-mono font-semibold text-accent">{value}</span>;
    }
    return <span className="text-fg">{String(value)}</span>;
  };

  const rightTone =
    validation.status === 'pass' ? 'success' : 'danger';
  const rightBadge =
    validation.status === 'pass'
      ? 'PASS · 轉成 DataFrame'
      : validation.status === 'syntax_error'
        ? 'SyntaxError · 解析崩潰'
        : 'ValidationError · 型別錯誤';

  return (
    <section
      id="ch3-break-lab"
      className="scroll-mt-24 space-y-5 rounded-2xl border border-border bg-card p-5 md:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Flask size={20} weight="duotone" className="text-accent" aria-hidden="true" />
            <h2 className="font-mono text-lg font-bold text-fg">
              互動實驗 3：Schema 破壞對比實驗室
            </h2>
            <ModeBadge mode={runMode} compact />
          </div>
          <p className="max-w-3xl text-xs leading-relaxed text-fg-muted">
            切換「純文字 Prompt 要 JSON」與「Pydantic Schema 強制鎖定」，前端會對右側輸出執行真實的瀏覽器{' '}
            <code className="rounded bg-muted px-1 font-mono text-info">JSON.parse()</code>{' '}
            與欄位型別／枚舉驗證。支援 Mock 基準故障樣本與 Live Gemini API 實測。
          </p>
        </div>

        <span className="rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-[11px] text-fg-muted">
          已執行解析：{pulseCount + 1} 次
        </span>
      </div>

      {/* Preset selector */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {CH3_PRESETS.map((item) => {
          const active = item.id === preset.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPreset(item.id)}
              aria-pressed={active}
              className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                active
                  ? 'border-info bg-info/10 text-fg'
                  : 'border-border bg-muted/40 text-fg-muted hover:border-info/45 hover:text-fg'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-fg">{item.title}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-info/20 text-info' : 'bg-surface text-fg-muted'
                  }`}
                >
                  {item.sourceTag}
                </span>
              </div>
              <span className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-fg-muted">
                {item.summary}
              </span>
            </button>
          );
        })}
      </div>

      {/* Direct Quick Switch + BreakItToggle */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap rounded-xl border border-border bg-muted/60 p-1"
            role="group"
            aria-label="輸出約束模式快速切換"
          >
            <button
              type="button"
              onClick={() => handleSetMode('pydantic_schema')}
              aria-pressed={!isPromptOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 text-xs font-semibold transition-colors ${
                !isPromptOnly
                  ? 'bg-accent text-on-accent'
                  : 'text-fg-muted hover:text-fg'
              }`}
            >
              <ShieldCheck size={14} weight="fill" aria-hidden="true" />
              Schema 強制鎖定
            </button>
            <button
              type="button"
              onClick={() => handleSetMode('prompt_only')}
              aria-pressed={isPromptOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isPromptOnly
                  ? 'border-danger/60 bg-danger/20 text-danger'
                  : 'border-transparent text-fg-muted hover:text-fg'
              }`}
            >
              <WarningCircle size={14} weight="fill" aria-hidden="true" />
              純文字 Prompt 要 JSON
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {runMode === 'live' && hasApiKey && (
              <label className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
                <span>模型：</span>
                <select
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  className="rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-fg focus:border-info focus:outline-none"
                >
                  {LIVE_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {activeLiveMatches && (
              <button
                type="button"
                onClick={handleResetToMockSample}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-fg hover:border-info/50"
              >
                <ArrowCounterClockwise size={14} aria-hidden="true" />
                切回 Mock 樣本
              </button>
            )}

            <button
              type="button"
              onClick={handleRunExperiment}
              disabled={isRunning}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {isRunning ? (
                <SpinnerGap size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <Play size={14} weight="fill" aria-hidden="true" />
              )}
              <span>
                {isRunning
                  ? '執行中…'
                  : runMode === 'live' && hasApiKey
                    ? '執行解析實驗（Live API）'
                    : '執行解析實驗（Mock）'}
              </span>
            </button>
          </div>
        </div>

        <BreakItToggle
          checked={isPromptOnly}
          onChange={(checked) =>
            handleSetMode(checked ? 'prompt_only' : 'pydantic_schema')
          }
          label="故意搞壞：改用純文字 Prompt 要求 JSON（移除 response_schema）"
          description="開啟後將拿掉 response_mime_type 與 response_schema 約束，僅靠自然語言拜託模型「只輸出 JSON」。"
          consequence={'下游失去文法約束解碼保護：模型隨時可能吐出 Markdown 程式碼圍欄、前後說明贅字、尾隨逗號、千分位字串 "4,200" 或自創 enum 值，直接讓管線拋出 SyntaxError / ValidationError。'}
        />
      </div>

      {/* Dirty Input & Schema Contract side-by-side */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-border bg-surface/60">
          <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-muted/60 px-3.5 py-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-fg">
              <FileText size={14} className="text-warning" aria-hidden="true" />
              髒資料原始輸入（Dirty Input）
            </span>
            <span className="font-mono text-[10px] text-fg-muted">{preset.sourceTag}</span>
          </div>
          <pre className="custom-scroll max-h-44 overflow-auto whitespace-pre-wrap p-3.5 font-mono text-[11px] leading-5 text-fg-muted">
            {preset.dirtyInput}
          </pre>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-surface/60">
          <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-muted/60 px-3.5 py-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-fg">
              <FileCode size={14} className="text-thinking" aria-hidden="true" />
              契約定義：{preset.schemaClassName}
            </span>
            <span className="font-mono text-[10px] text-fg-muted">
              {preset.fields.length} 個必填欄位
            </span>
          </div>
          <div className="custom-scroll max-h-44 overflow-auto p-3">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-border/70 font-mono text-fg-muted">
                <tr>
                  <th className="pb-1.5 pr-2 font-medium">欄位鍵名</th>
                  <th className="pb-1.5 pr-2 font-medium">型別 / 限制</th>
                  <th className="pb-1.5 font-medium">說明</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {preset.fields.map((f) => (
                  <tr key={f.key}>
                    <td className="py-1.5 pr-2 font-mono font-semibold text-info">{f.key}</td>
                    <td className="py-1.5 pr-2 font-mono text-thinking">
                      {f.enumValues ? `enum(${f.enumValues.join('|')})` : f.type}
                    </td>
                    <td className="py-1.5 text-fg-muted">{f.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Live API status or error banner */}
      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/50 bg-danger/10 px-4 py-3 text-xs leading-relaxed text-fg"
        >
          <XCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
          <div>
            <strong className="font-mono text-danger">Live API 呼叫失敗：</strong>
            {apiError}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/40 px-3.5 py-2 text-[11px] text-fg-muted">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              activeLiveMatches ? 'bg-accent' : 'bg-info'
            }`}
            aria-hidden="true"
          />
          {activeLiveMatches ? (
            <span>
              目前顯示：<strong className="text-accent">Gemini Live 實測回應</strong>（
              <code className="font-mono">{liveSnapshot.modelId}</code> · 耗時{' '}
              <span className="font-mono text-fg">{liveSnapshot.latencyMs} ms</span>
              {typeof liveSnapshot.promptTokens === 'number' &&
                ` · Input ${liveSnapshot.promptTokens} / Output ${liveSnapshot.outputTokens ?? '?'} tokens`}
              ）
            </span>
          ) : (
            <span>
              目前顯示：<strong className="text-info">Mock 基準樣本</strong>（
              {isPromptOnly ? '典型失敗輸出' : 'Schema 鎖定合格輸出'}）
              {lastMockRunAt ? ' · 已重新執行瀏覽器 JSON.parse() 驗證' : ''}
            </span>
          )}
        </div>
        <span className="font-mono">
          {isPromptOnly
            ? 'Config: 無 response_schema'
            : `Config: response_schema=${preset.schemaClassName}`}
        </span>
      </div>

      {/* Main Side-by-Side Comparison Viewport */}
      <CompareViewport
        left={{
          title: '原始模型輸出（Raw Output）',
          badge: isPromptOnly ? 'PROMPT-ONLY（無約束）' : 'SCHEMA LOCKED（受文法約束）',
          tone: isPromptOnly ? 'warning' : 'info',
          content: (
            <div className="space-y-3">
              <pre className="custom-scroll max-h-72 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-bg/90 p-3.5 font-mono text-xs leading-5 text-fg">
                {activeRawOutput}
              </pre>

              {!activeLiveMatches && isPromptOnly && (
                <div className="space-y-1.5 rounded-lg border border-danger/35 bg-danger/10 p-3 text-xs">
                  <div className="font-mono text-[11px] font-bold text-danger">
                    本樣本植入的典型故障點：
                  </div>
                  <ul className="space-y-1 text-fg-muted">
                    {preset.brokenFailureHighlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-0.5 font-mono text-danger">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeLiveMatches && isPromptOnly && validation.status === 'pass' && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs leading-relaxed text-fg">
                  <strong className="font-mono text-warning">工程提醒：</strong>
                  這次 Live API 剛好「運氣好」回傳了合法 JSON，但沒有{' '}
                  <code className="rounded bg-muted px-1 font-mono">response_schema</code>{' '}
                  保護時，大量批次處理或遇到雜亂 PDF 仍無法保證 100% 不噴錯。可點擊「切回 Mock 樣本」檢視典型崩潰案例。
                </div>
              )}

              {!isPromptOnly && (
                <div className="flex items-start gap-2 rounded-lg border border-accent/35 bg-accent/10 p-3 text-xs leading-relaxed text-fg">
                  <ShieldCheck
                    size={16}
                    weight="fill"
                    className="mt-0.5 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span>
                    已啟用 <code className="font-mono text-accent">response_mime_type=&quot;application/json&quot;</code>{' '}
                    與 <code className="font-mono text-accent">response_schema</code>：解碼階段即限制模型只能生成符合{' '}
                    <code className="font-mono">{preset.schemaClassName}</code> 的 Token。
                  </span>
                </div>
              )}
            </div>
          ),
        }}
        right={{
          title: '解析與 Schema 驗證結果（Real JSON.parse + 型別檢查）',
          badge: rightBadge,
          tone: rightTone,
          content: (
            <div className="space-y-3">
              {/* Stage 1: SyntaxError Crash */}
              {validation.status === 'syntax_error' && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-danger/55 bg-danger/10 p-3.5">
                    <div className="flex items-center gap-2 font-mono text-xs font-bold text-danger">
                      <XCircle size={17} weight="fill" aria-hidden="true" />
                      <span>JSON.parse() 崩潰：SyntaxError</span>
                    </div>
                    <pre className="mt-2 overflow-x-auto rounded bg-bg/90 p-2.5 font-mono text-[11px] text-danger">
                      {validation.syntaxErrorMessage}
                    </pre>
                  </div>

                  <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-3 text-xs">
                    <div className="font-mono text-[11px] font-semibold text-fg">
                      自動診斷原因：
                    </div>
                    <ul className="space-y-1 text-fg-muted">
                      {validation.syntaxDiagnostics.map((diag, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <WarningCircle
                            size={14}
                            weight="fill"
                            className="mt-0.5 shrink-0 text-warning"
                            aria-hidden="true"
                          />
                          <span>{diag}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-danger/35 bg-bg/70 px-3 py-2 text-xs text-fg-muted">
                    <Database size={15} className="shrink-0 text-danger" aria-hidden="true" />
                    <span>
                      管線狀態：<strong className="text-danger">已中斷</strong> — 無法轉為{' '}
                      <code className="font-mono">{preset.schemaClassName}</code> 或寫入 Pandas DataFrame。
                    </span>
                  </div>
                </div>
              )}

              {/* Stage 2: ValidationError */}
              {validation.status === 'validation_error' && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-danger/55 bg-danger/10 p-3.5">
                    <div className="flex items-center gap-2 font-mono text-xs font-bold text-danger">
                      <WarningCircle size={17} weight="fill" aria-hidden="true" />
                      <span>
                        JSON.parse() 通過，但 Schema 驗證失敗（{validation.issues.length} 項錯誤）
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-fg-muted">
                      這類「合法 JSON 但型別／枚舉錯誤」不會在 <code className="font-mono">json.loads()</code> 報錯，卻會在財務加總、SQL 寫入或工單路由時引發靜默故障。
                    </p>
                  </div>

                  <ul className="space-y-2">
                    {validation.issues.map((issue, idx) => (
                      <li
                        key={`${issue.field}-${idx}`}
                        className="rounded-lg border border-danger/35 bg-bg/80 p-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-danger">{issue.field}</span>
                          <span className="rounded bg-danger/15 px-1.5 py-0.5 font-mono text-[10px] text-danger">
                            {issue.kind}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-fg">{issue.message}</p>
                        <div className="mt-1 flex flex-wrap gap-3 font-mono text-[10px] text-fg-muted">
                          <span>
                            預期：<span className="text-accent">{issue.expected}</span>
                          </span>
                          <span>
                            實際：<span className="text-danger">{issue.actual}</span>
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Stage 3: Full Pass + DataFrame preview */}
              {validation.status === 'pass' && validation.parsedObject && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-accent/45 bg-accent/10 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 font-mono text-xs font-bold text-accent">
                      <CheckCircle size={17} weight="fill" aria-hidden="true" />
                      <span>JSON.parse() 與 {preset.schemaClassName} 全部通過</span>
                    </div>
                    <span className="font-mono text-[10px] text-accent">
                      {preset.fields.length}/{preset.fields.length} FIELDS OK
                    </span>
                  </div>

                  {validation.extraKeys.length > 0 && (
                    <div className="rounded-lg border border-warning/35 bg-warning/10 px-3 py-2 text-[11px] text-fg-muted">
                      提醒：輸出包含額外未定義欄位{' '}
                      <code className="font-mono text-warning">
                        {validation.extraKeys.join(', ')}
                      </code>
                      （使用 <code className="font-mono">response_schema</code> 可避免多餘鍵名）。
                    </div>
                  )}

                  {/* Clean DataFrame Preview */}
                  <div className="overflow-hidden rounded-lg border border-border bg-bg/90">
                    <div className="flex items-center gap-2 border-b border-border/80 bg-muted/60 px-3 py-1.5 text-[11px] font-semibold text-fg">
                      <Table size={14} className="text-accent" aria-hidden="true" />
                      <span className="font-mono">{preset.dfPreviewTitle}</span>
                    </div>
                    <div className="custom-scroll overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-border/70 bg-surface/60 font-mono text-[10px] text-fg-muted">
                          <tr>
                            <th className="px-3 py-2 font-medium">Column</th>
                            <th className="px-3 py-2 font-medium">Dtype</th>
                            <th className="px-3 py-2 font-medium">Row[0] Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {preset.fields.map((field) => (
                            <tr key={field.key}>
                              <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-semibold text-info">
                                {field.key}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2 font-mono text-[10px] text-fg-muted">
                                {field.type}
                              </td>
                              <td className="px-3 py-2 text-[11px]">
                                {formatCellValue(validation.parsedObject?.[field.key])}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ),
        }}
      />

      {/* Dynamic google-genai Python snippet */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code size={18} weight="duotone" className="text-info" aria-hidden="true" />
            <h3 className="font-mono text-sm font-bold text-fg">
              動態對應 Python SDK 程式碼（依實驗狀態即時生成）
            </h3>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="選擇多模態輸入管道"
          >
            {CHANNEL_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = codeChannel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCodeChannel(opt.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-thinking/60 bg-thinking/15 text-thinking'
                      : 'border-border bg-muted/50 text-fg-muted hover:text-fg'
                  }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{opt.label}</span>
                  <span className="hidden font-mono text-[10px] opacity-80 sm:inline">
                    {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <CodeSnippetBox
          title={`ch3_${preset.id}_${mode}.py`}
          code={generatedPython}
          language="python"
          verifiedSdk
        />
      </div>
    </section>
  );
}
