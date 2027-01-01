import {
  CheckCircle,
  ClockCountdown,
  Code,
  Coins,
  Info,
  Lightning,
  SlidersHorizontal,
  TrendUp,
  Warning,
  WarningOctagon,
} from '@phosphor-icons/react';
import { useMemo, useRef, useState } from 'react';
import { CostComparisonChart } from '../../components/charts/CostComparisonChart';
import { BreakItToggle } from '../../components/common/BreakItToggle';
import { CodeSnippetBox } from '../../components/common/CodeSnippetBox';
import { ColabGuideCard } from '../../components/common/ColabGuideCard';
import { GEMINI_MODELS } from '../../config/models';
import { useAppStore } from '../../store/AppStoreContext';
import type { Ch5InputsConfig } from '../../types/state';
import {
  calculateCh5Costs,
  DAYS_PER_MONTH,
  DYNAMIC_INPUT_TOKENS_PER_CALL,
  formatUsd,
  generateBatchJsonlSnippet,
  generateCh5PythonSnippet,
  IMPLICIT_CACHE_HIT_RATE,
  OUTPUT_TOKENS_PER_CALL,
  TRAP_PRESET,
} from './ch5CostMath';

const CALL_PRESETS = [5, 30, 120, 500, 1500, 3000];
const TOKEN_PRESETS = [1500, 8000, 32000, 100000, 200000];

export function TokenCostSimulator() {
  const { state, updateLabConfig } = useAppStore();
  const inputs = state.labConfigs.ch5Inputs;
  const previousInputsRef = useRef<Ch5InputsConfig | null>(null);
  const [codeTab, setCodeTab] = useState<'python' | 'jsonl'>('python');

  const isTrapActive =
    inputs.staticTokens === TRAP_PRESET.staticTokens &&
    inputs.dailyCalls === TRAP_PRESET.dailyCalls &&
    inputs.cacheTtlHours === TRAP_PRESET.cacheTtlHours;

  const result = useMemo(() => calculateCh5Costs(inputs), [inputs]);
  const pythonSnippet = useMemo(
    () => generateCh5PythonSnippet(result.model, result.inputs),
    [result.model, result.inputs]
  );
  const batchJsonlSnippet = useMemo(
    () => generateBatchJsonlSnippet(result.model, result.inputs),
    [result.model, result.inputs]
  );

  const patchInputs = (partial: Partial<Ch5InputsConfig>) => {
    updateLabConfig('ch5Inputs', {
      ...inputs,
      ...partial,
    });
  };

  const handleToggleTrap = (next: boolean) => {
    if (next) {
      previousInputsRef.current = { ...inputs };
      patchInputs(TRAP_PRESET);
    } else if (previousInputsRef.current) {
      const prev = previousInputsRef.current;
      previousInputsRef.current = null;
      updateLabConfig('ch5Inputs', {
        ...prev,
        modelId: inputs.modelId,
      });
    } else {
      patchInputs({
        staticTokens: 32_000,
        dailyCalls: 120,
        cacheTtlHours: 6,
      });
    }
  };

  const trapPreview = useMemo(
    () =>
      calculateCh5Costs({
        modelId: inputs.modelId,
        ...TRAP_PRESET,
      }),
    [inputs.modelId]
  );

  return (
    <div className="space-y-6">
      {/* Header & Break-it Toggle */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={18} weight="duotone" className="text-info" aria-hidden="true" />
              <h3 className="font-mono text-sm font-bold text-fg">模擬參數控制面板</h3>
            </div>
            <span className="rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-fg-muted">
              自動儲存
            </span>
          </div>

          {/* Model Selector */}
          <div className="space-y-1.5">
            <label htmlFor="ch5-model" className="block text-xs font-semibold text-fg">
              目標 Gemini 模型
            </label>
            <select
              id="ch5-model"
              value={result.model.id}
              onChange={(e) => patchInputs({ modelId: e.target.value })}
              className="w-full rounded-xl border border-border bg-muted/70 px-3 py-2 font-mono text-xs text-fg focus:border-info focus:outline-none"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} — 門檻 {m.explicitCacheMinTokens.toLocaleString('en-US')} / 儲存 $
                  {m.cacheStoragePer1MPerHour.toFixed(2)}/hr
                </option>
              ))}
            </select>
            <p className="text-[11px] leading-relaxed text-fg-muted">{result.model.note}</p>
          </div>

          {/* Static Prefix Tokens */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ch5-tokens" className="text-xs font-semibold text-fg">
                固定前綴文件 Token 數
              </label>
              <span className="font-mono text-xs font-bold text-info">
                {result.inputs.staticTokens.toLocaleString('en-US')} tokens
              </span>
            </div>
            <input
              id="ch5-tokens"
              type="range"
              min={1000}
              max={250000}
              step={1000}
              value={result.inputs.staticTokens}
              onChange={(e) => patchInputs({ staticTokens: Number(e.target.value) })}
              className="h-2 w-full accent-info"
            />
            <div className="flex flex-wrap gap-1.5">
              {TOKEN_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => patchInputs({ staticTokens: val })}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                    result.inputs.staticTokens === val
                      ? 'border-info bg-info/15 font-semibold text-info'
                      : 'border-border bg-muted/50 text-fg-muted hover:text-fg'
                  }`}
                >
                  {val >= 1000 ? `${val / 1000}K` : val}
                </button>
              ))}
            </div>
          </div>

          {/* Daily Calls */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ch5-calls" className="text-xs font-semibold text-fg">
                每日呼叫次數
              </label>
              <span className="font-mono text-xs font-bold text-accent">
                {result.inputs.dailyCalls.toLocaleString('en-US')} 次 / 日
              </span>
            </div>
            <input
              id="ch5-calls"
              type="range"
              min={1}
              max={5000}
              step={1}
              value={result.inputs.dailyCalls}
              onChange={(e) => patchInputs({ dailyCalls: Number(e.target.value) })}
              className="h-2 w-full accent-accent"
            />
            <div className="flex flex-wrap gap-1.5">
              {CALL_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => patchInputs({ dailyCalls: val })}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                    result.inputs.dailyCalls === val
                      ? 'border-accent bg-accent/15 font-semibold text-accent'
                      : 'border-border bg-muted/50 text-fg-muted hover:text-fg'
                  }`}
                >
                  {val.toLocaleString('en-US')}
                </button>
              ))}
            </div>
          </div>

          {/* Cache TTL Hours */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ch5-ttl" className="text-xs font-semibold text-fg">
                顯式快取存活時數（TTL / 日）
              </label>
              <span className="font-mono text-xs font-bold text-thinking">
                {result.inputs.cacheTtlHours} hr / 日
              </span>
            </div>
            <input
              id="ch5-ttl"
              type="range"
              min={1}
              max={24}
              step={1}
              value={result.inputs.cacheTtlHours}
              onChange={(e) => patchInputs({ cacheTtlHours: Number(e.target.value) })}
              className="h-2 w-full accent-thinking"
            />
            <div className="flex justify-between font-mono text-[10px] text-fg-muted">
              <span>1 hr（短期衝刺）</span>
              <span>12 hr（上班時段）</span>
              <span>24 hr（全天常駐）</span>
            </div>
          </div>

          {/* Break-it Toggle */}
          <BreakItToggle
            checked={isTrapActive}
            onChange={handleToggleTrap}
            label="故意搞壞：低頻長存顯式快取陷阱"
            description="一鍵載入「100K 文件開 24h 顯式快取，但每日僅查詢 5 次」的反模式參數，驗證儲存費如何吞噬折扣。"
            consequence={`在 ${result.model.label} 下，顯式快取每月需額外支付 ${formatUsd(trapPreview.explicit.monthlyStorageCost)} 儲存費，總月費反而比一般呼叫多花 ${formatUsd(trapPreview.explicitExtraCost)}！`}
          />

          {/* Transparent Assumptions Note */}
          <div className="rounded-xl border border-border/80 bg-muted/40 p-3 text-[11px] leading-relaxed text-fg-muted">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-fg">
              <Info size={13} className="text-info" aria-hidden="true" />
              計費模型假設說明（透明揭露）
            </div>
            <ul className="list-disc space-y-0.5 pl-4">
              <li>
                以 <strong>{DAYS_PER_MONTH} 天／月</strong> 計算，單次呼叫假設含{' '}
                <strong>{DYNAMIC_INPUT_TOKENS_PER_CALL} dynamic input tokens</strong> 與{' '}
                <strong>{OUTPUT_TOKENS_PER_CALL} output tokens</strong>。
              </li>
              <li>
                Implicit Cache 假設暖快取命中率{' '}
                <strong>{Math.round(IMPLICIT_CACHE_HIT_RATE * 100)}%</strong>（零儲存費）。
              </li>
              <li>
                費率採教材參考基準（USD / 1M tokens），實務上重建顯式快取時亦會產生一次寫入輸入計費；正式估算請以官方最新價目為準。
              </li>
            </ul>
          </div>
        </div>

        {/* Right Side: Alert Banners + KPI Strip + Charts */}
        <div className="min-w-0 space-y-4 lg:col-span-7">
          {/* Dynamic Status Banners */}
          {result.belowExplicitThreshold && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-warning/60 bg-warning/10 p-4 text-xs leading-relaxed text-fg"
            >
              <Warning size={20} weight="fill" className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-mono text-sm font-bold text-warning">
                  未達快取最低 Token 門檻（無法啟用快取）
                </p>
                <p>
                  目前前綴僅{' '}
                  <strong className="font-mono">
                    {result.inputs.staticTokens.toLocaleString('en-US')}
                  </strong>{' '}
                  tokens，低於 {result.model.label} 最低門檻{' '}
                  <strong className="font-mono">
                    {result.model.explicitCacheMinTokens.toLocaleString('en-US')}
                  </strong>{' '}
                  tokens（2.5 系列為 2,048；3.x 系列為 4,096）。建議改用{' '}
                  <strong>一般呼叫</strong> 或離線 <strong>Batch API</strong>。
                </p>
              </div>
            </div>
          )}

          {result.explicitMoreExpensiveThanStandard && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-danger/60 bg-danger/10 p-4 text-xs leading-relaxed text-fg"
            >
              <WarningOctagon
                size={22}
                weight="fill"
                className="mt-0.5 shrink-0 text-danger"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-mono text-sm font-bold text-danger">
                  開顯式快取反而更貴！每月多花 {formatUsd(result.explicitExtraCost)}
                </p>
                <p>
                  目前每日僅呼叫{' '}
                  <strong className="font-mono">{result.inputs.dailyCalls.toLocaleString('en-US')}</strong>{' '}
                  次，尚未跨過損益平衡門檻{' '}
                  <strong className="font-mono text-danger">
                    {result.breakEvenDailyCalls?.toLocaleString('en-US')} 次／日
                  </strong>
                  （儲存費 {formatUsd(result.explicit.monthlyStorageCost)} 已大於快取輸入省下的金額）。請改用免費的{' '}
                  <strong>Implicit Cache</strong>、縮短 TTL，或離線改跑 <strong>Batch API</strong>。
                </p>
              </div>
            </div>
          )}

          {!result.belowExplicitThreshold && !result.explicitMoreExpensiveThanStandard && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-accent/50 bg-accent/10 p-4 text-xs leading-relaxed text-fg"
            >
              <CheckCircle
                size={20}
                weight="fill"
                className="mt-0.5 shrink-0 text-accent"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-mono text-sm font-bold text-accent">
                  顯式快取已跨過損益平衡！每月比 Standard 省{' '}
                  {formatUsd(result.explicit.savingsVsStandard)}（
                  {Math.round(result.explicit.savingsPercent)}%）
                </p>
                <p>
                  只要每日呼叫維持在{' '}
                  <strong className="font-mono">
                    {result.breakEvenDailyCalls?.toLocaleString('en-US')} 次
                  </strong>{' '}
                  以上，顯式快取就能抵銷 TTL 儲存費 {formatUsd(result.explicit.monthlyStorageCost)}。
                  若查詢對延遲不敏感，仍可評估 <strong>Batch API</strong>（{formatUsd(result.batch.monthlyTotal)}）。
                </p>
              </div>
            </div>
          )}

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-fg-muted">
                <TrendUp size={13} className="text-danger" aria-hidden="true" />
                損益平衡呼叫數
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-fg">
                {result.breakEvenDailyCalls !== null
                  ? `${result.breakEvenDailyCalls.toLocaleString('en-US')}`
                  : 'N/A'}
                <span className="ml-1 text-[10px] font-normal text-fg-muted">次/日</span>
              </div>
              <div className="mt-0.5 text-[10px] text-fg-muted">
                僅與費率及 TTL 有關
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-fg-muted">
                <Lightning size={13} className="text-info" aria-hidden="true" />
                最佳即時方案
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-info">
                {result.bestRealtimeStrategy.shortLabel}
              </div>
              <div className="mt-0.5 font-mono text-xs text-fg">
                {formatUsd(result.bestRealtimeStrategy.monthlyTotal)}/月
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-fg-muted">
                <Coins size={13} className="text-accent" aria-hidden="true" />
                全場最省（含離線）
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-accent">
                {result.bestStrategy.shortLabel}
              </div>
              <div className="mt-0.5 font-mono text-xs text-fg">
                {formatUsd(result.bestStrategy.monthlyTotal)}/月
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-fg-muted">
                <ClockCountdown size={13} className="text-thinking" aria-hidden="true" />
                顯式快取儲存費
              </div>
              <div
                className={`mt-1 font-mono text-lg font-bold ${
                  result.explicitMoreExpensiveThanStandard ? 'text-danger' : 'text-warning'
                }`}
              >
                {formatUsd(result.explicit.monthlyStorageCost)}
              </div>
              <div className="mt-0.5 text-[10px] text-fg-muted">
                {result.inputs.cacheTtlHours}h × 30 日
              </div>
            </div>
          </div>

          {/* Native Responsive SVG Charts + Accessible Table */}
          <CostComparisonChart result={result} />
        </div>
      </div>

      {/* Dynamic Code Snippets */}
      <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code size={18} weight="duotone" className="text-accent" aria-hidden="true" />
            <h3 className="font-mono text-sm font-bold text-fg">
              對應目前參數的實戰程式碼（即時同步）
            </h3>
          </div>

          <div className="flex rounded-lg border border-border bg-muted p-0.5">
            <button
              type="button"
              onClick={() => setCodeTab('python')}
              aria-pressed={codeTab === 'python'}
              className={`rounded-md px-3 py-1 font-mono text-xs transition-colors ${
                codeTab === 'python'
                  ? 'bg-card font-semibold text-fg shadow-sm'
                  : 'text-fg-muted hover:text-fg'
              }`}
            >
              Python SDK（count_tokens + caches）
            </button>
            <button
              type="button"
              onClick={() => setCodeTab('jsonl')}
              aria-pressed={codeTab === 'jsonl'}
              className={`rounded-md px-3 py-1 font-mono text-xs transition-colors ${
                codeTab === 'jsonl'
                  ? 'bg-card font-semibold text-fg shadow-sm'
                  : 'text-fg-muted hover:text-fg'
              }`}
            >
              Batch JSONL（cachedContent）
            </button>
          </div>
        </div>

        {codeTab === 'python' ? (
          <CodeSnippetBox
            title={`ch5_${result.model.id}_explicit_cache.py`}
            language="python"
            code={pythonSnippet}
          />
        ) : (
          <CodeSnippetBox
            title="batch_requests.jsonl"
            language="json"
            verifiedSdk={false}
            code={batchJsonlSnippet}
          />
        )}
      </div>

      {/* Colab Guide */}
      <ColabGuideCard
        title="Colab 實戰：用 count_tokens 與 Explicit Caching 驗證帳單節省"
        description="將上方產生的參數直接帶入 Colab 筆記本，實測前綴 Token 計算、快取建立／查詢與主動清理流程。"
        notebookFile="ch5_caching_and_tokens.ipynb"
        showAiStudioLink
        steps={[
          '開啟筆記本並於 Colab Secrets 設定 GEMINI_API_KEY，確認使用最新版 google-genai 套件。',
          '載入一份超過模型門檻（2.5 系列為 2,048 tokens）的 PDF 或技術文件，先呼叫 client.models.count_tokens 記錄基準數量。',
          '分別以「一般呼叫」與「client.caches.create + cached_content」執行 3 次查詢，比對 response.usage_metadata 中的 cached_content_token_count 與延遲。',
          '實測完成後執行 client.caches.delete(name=cache.name)，避免測試用快取殘留並持續計收每小時儲存費。',
        ]}
      />
    </div>
  );
}
