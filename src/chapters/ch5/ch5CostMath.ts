import { getModelSpec, type GeminiModelSpec } from '../../config/models';
import type { Ch5InputsConfig } from '../../types/state';

export const DAYS_PER_MONTH = 30;
export const DYNAMIC_INPUT_TOKENS_PER_CALL = 250;
export const OUTPUT_TOKENS_PER_CALL = 400;
export const IMPLICIT_CACHE_HIT_RATE = 0.75;

export const TRAP_PRESET: Omit<Ch5InputsConfig, 'modelId'> = {
  staticTokens: 100_000,
  dailyCalls: 5,
  cacheTtlHours: 24,
};

export type StrategyId = 'standard' | 'implicit' | 'explicit' | 'batch';

export interface StrategyBreakdown {
  id: StrategyId;
  label: string;
  shortLabel: string;
  active: boolean;
  unavailableReason?: string;
  latencyLabel: string;
  monthlyTotal: number;
  monthlyStaticInputCost: number;
  monthlyDynamicInputCost: number;
  monthlyOutputCost: number;
  monthlyStorageCost: number;
  savingsVsStandard: number;
  savingsPercent: number;
  note: string;
}

export interface CostCurvePoint {
  dailyCalls: number;
  standard: number;
  implicit: number;
  explicit: number;
  batch: number;
}

export interface CostSimulationResult {
  model: GeminiModelSpec;
  inputs: Ch5InputsConfig;
  monthlyCalls: number;
  strategies: StrategyBreakdown[];
  standard: StrategyBreakdown;
  implicit: StrategyBreakdown;
  explicit: StrategyBreakdown;
  batch: StrategyBreakdown;
  bestStrategy: StrategyBreakdown;
  bestRealtimeStrategy: StrategyBreakdown;
  belowImplicitThreshold: boolean;
  belowExplicitThreshold: boolean;
  explicitMoreExpensiveThanStandard: boolean;
  explicitExtraCost: number;
  exactBreakEvenDailyCalls: number | null;
  breakEvenDailyCalls: number | null;
  curvePoints: CostCurvePoint[];
  chartMaxDailyCalls: number;
}

const TOKENS_PER_MILLION = 1_000_000;

function roundNiceCeiling(value: number): number {
  if (value <= 60) return 60;
  if (value <= 120) return 120;
  if (value <= 200) return 200;
  if (value <= 300) return 300;
  if (value <= 500) return 500;
  if (value <= 1000) return Math.ceil(value / 100) * 100;
  if (value <= 2500) return Math.ceil(value / 250) * 250;
  return Math.ceil(value / 500) * 500;
}

export function computeStrategyTotalsForDailyCalls(
  model: GeminiModelSpec,
  staticTokens: number,
  dailyCalls: number,
  cacheTtlHours: number
): Record<StrategyId, number> {
  const monthlyCalls = dailyCalls * DAYS_PER_MONTH;
  const staticM = (monthlyCalls * staticTokens) / TOKENS_PER_MILLION;
  const dynamicM = (monthlyCalls * DYNAMIC_INPUT_TOKENS_PER_CALL) / TOKENS_PER_MILLION;
  const outputM = (monthlyCalls * OUTPUT_TOKENS_PER_CALL) / TOKENS_PER_MILLION;

  const standardStatic = staticM * model.inputPricePer1M;
  const standardDynamic = dynamicM * model.inputPricePer1M;
  const standardOutput = outputM * model.outputPricePer1M;
  const standardTotal = standardStatic + standardDynamic + standardOutput;

  const implicitActive = staticTokens >= model.implicitCacheMinTokens;
  const implicitStaticRate = implicitActive
    ? IMPLICIT_CACHE_HIT_RATE * model.cachedInputPricePer1M +
      (1 - IMPLICIT_CACHE_HIT_RATE) * model.inputPricePer1M
    : model.inputPricePer1M;
  const implicitTotal = staticM * implicitStaticRate + standardDynamic + standardOutput;

  const explicitActive = staticTokens >= model.explicitCacheMinTokens;
  const storageCost = explicitActive
    ? (staticTokens / TOKENS_PER_MILLION) *
      model.cacheStoragePer1MPerHour *
      cacheTtlHours *
      DAYS_PER_MONTH
    : 0;
  const explicitStatic = explicitActive
    ? staticM * model.cachedInputPricePer1M
    : standardStatic;
  const explicitTotal = explicitStatic + standardDynamic + standardOutput + storageCost;

  const batchTotal = standardTotal * model.batchDiscountFactor;

  return {
    standard: standardTotal,
    implicit: implicitTotal,
    explicit: explicitTotal,
    batch: batchTotal,
  };
}

export function calculateCh5Costs(rawInputs: Ch5InputsConfig): CostSimulationResult {
  const model = getModelSpec(rawInputs.modelId);
  const inputs: Ch5InputsConfig = {
    modelId: model.id,
    staticTokens: Math.min(250_000, Math.max(1_000, Math.round(rawInputs.staticTokens))),
    dailyCalls: Math.min(5_000, Math.max(1, Math.round(rawInputs.dailyCalls))),
    cacheTtlHours: Math.min(24, Math.max(1, Math.round(rawInputs.cacheTtlHours))),
  };

  const monthlyCalls = inputs.dailyCalls * DAYS_PER_MONTH;
  const staticM = (monthlyCalls * inputs.staticTokens) / TOKENS_PER_MILLION;
  const dynamicM = (monthlyCalls * DYNAMIC_INPUT_TOKENS_PER_CALL) / TOKENS_PER_MILLION;
  const outputM = (monthlyCalls * OUTPUT_TOKENS_PER_CALL) / TOKENS_PER_MILLION;

  const standardStatic = staticM * model.inputPricePer1M;
  const standardDynamic = dynamicM * model.inputPricePer1M;
  const standardOutput = outputM * model.outputPricePer1M;
  const standardTotal = standardStatic + standardDynamic + standardOutput;

  const belowImplicitThreshold = inputs.staticTokens < model.implicitCacheMinTokens;
  const belowExplicitThreshold = inputs.staticTokens < model.explicitCacheMinTokens;

  // Implicit cache: 75% warm hit rate, $0 storage
  const implicitStaticRate = belowImplicitThreshold
    ? model.inputPricePer1M
    : IMPLICIT_CACHE_HIT_RATE * model.cachedInputPricePer1M +
      (1 - IMPLICIT_CACHE_HIT_RATE) * model.inputPricePer1M;
  const implicitStatic = staticM * implicitStaticRate;
  const implicitTotal = implicitStatic + standardDynamic + standardOutput;

  // Explicit cache: 100% cached input rate + hourly TTL storage cost per day * 30 days
  const explicitStorage = belowExplicitThreshold
    ? 0
    : (inputs.staticTokens / TOKENS_PER_MILLION) *
      model.cacheStoragePer1MPerHour *
      inputs.cacheTtlHours *
      DAYS_PER_MONTH;
  const explicitStatic = belowExplicitThreshold
    ? standardStatic
    : staticM * model.cachedInputPricePer1M;
  const explicitTotal = explicitStatic + standardDynamic + standardOutput + explicitStorage;

  // Batch API: 50% discount on both input and output
  const batchFactor = model.batchDiscountFactor;
  const batchStatic = standardStatic * batchFactor;
  const batchDynamic = standardDynamic * batchFactor;
  const batchOutput = standardOutput * batchFactor;
  const batchTotal = batchStatic + batchDynamic + batchOutput;

  const savingsPct = (cost: number) =>
    standardTotal > 0 ? ((standardTotal - cost) / standardTotal) * 100 : 0;

  const standard: StrategyBreakdown = {
    id: 'standard',
    label: '一般呼叫（Standard）',
    shortLabel: 'Standard',
    active: true,
    latencyLabel: `即時 ~${(model.avgBaseLatencyMs / 1000).toFixed(2)}s`,
    monthlyTotal: standardTotal,
    monthlyStaticInputCost: standardStatic,
    monthlyDynamicInputCost: standardDynamic,
    monthlyOutputCost: standardOutput,
    monthlyStorageCost: 0,
    savingsVsStandard: 0,
    savingsPercent: 0,
    note: '每次完整計費固定前綴與動態提示，無儲存費與門檻限制。',
  };

  const implicit: StrategyBreakdown = {
    id: 'implicit',
    label: '隱式快取（Implicit Cache）',
    shortLabel: 'Implicit',
    active: !belowImplicitThreshold,
    unavailableReason: belowImplicitThreshold
      ? `低於 ${model.label} 最低門檻 ${model.implicitCacheMinTokens.toLocaleString('en-US')} tokens`
      : undefined,
    latencyLabel: belowImplicitThreshold
      ? `即時 ~${(model.avgBaseLatencyMs / 1000).toFixed(2)}s`
      : `即時 ~${((model.avgBaseLatencyMs * 0.85) / 1000).toFixed(2)}s`,
    monthlyTotal: implicitTotal,
    monthlyStaticInputCost: implicitStatic,
    monthlyDynamicInputCost: standardDynamic,
    monthlyOutputCost: standardOutput,
    monthlyStorageCost: 0,
    savingsVsStandard: standardTotal - implicitTotal,
    savingsPercent: savingsPct(implicitTotal),
    note: belowImplicitThreshold
      ? '尚未跨越自動快取門檻，實際計費等同一般呼叫。'
      : `系統自動觸發（假設 ${Math.round(IMPLICIT_CACHE_HIT_RATE * 100)}% 命中率），零儲存費、命中享約 90% 折扣。`,
  };

  const explicit: StrategyBreakdown = {
    id: 'explicit',
    label: '顯式快取（Explicit Cache）',
    shortLabel: 'Explicit',
    active: !belowExplicitThreshold,
    unavailableReason: belowExplicitThreshold
      ? `低於 ${model.label} 最低門檻 ${model.explicitCacheMinTokens.toLocaleString('en-US')} tokens`
      : undefined,
    latencyLabel: belowExplicitThreshold
      ? `即時 ~${(model.avgBaseLatencyMs / 1000).toFixed(2)}s`
      : `即時 ~${((model.avgBaseLatencyMs * 0.72) / 1000).toFixed(2)}s`,
    monthlyTotal: explicitTotal,
    monthlyStaticInputCost: explicitStatic,
    monthlyDynamicInputCost: standardDynamic,
    monthlyOutputCost: standardOutput,
    monthlyStorageCost: explicitStorage,
    savingsVsStandard: standardTotal - explicitTotal,
    savingsPercent: savingsPct(explicitTotal),
    note: belowExplicitThreshold
      ? '無法建立 CachedContent，實際回退為一般呼叫費率。'
      : `100% 保證命中快取費率，但每日須負擔 ${inputs.cacheTtlHours} hr 儲存費。`,
  };

  const batch: StrategyBreakdown = {
    id: 'batch',
    label: 'Batch API（非同步批次）',
    shortLabel: 'Batch API',
    active: true,
    latencyLabel: '非同步 ≤ 24h SLA',
    monthlyTotal: batchTotal,
    monthlyStaticInputCost: batchStatic,
    monthlyDynamicInputCost: batchDynamic,
    monthlyOutputCost: batchOutput,
    monthlyStorageCost: 0,
    savingsVsStandard: standardTotal - batchTotal,
    savingsPercent: savingsPct(batchTotal),
    note: '輸入與輸出同步享 50% 折扣，適合離線報表、分類與資料清洗任務。',
  };

  const strategies: StrategyBreakdown[] = [standard, implicit, explicit, batch];

  // Exact analytical break-even daily calls where Explicit Cache == Standard:
  // dailyCalls * (inputPrice - cachedInputPrice) = cacheStoragePer1MPerHour * ttlHours
  const per1MSavingsPerCall = model.inputPricePer1M - model.cachedInputPricePer1M;
  const exactBreakEvenDailyCalls =
    !belowExplicitThreshold && per1MSavingsPerCall > 0
      ? (model.cacheStoragePer1MPerHour * inputs.cacheTtlHours) / per1MSavingsPerCall
      : null;
  const breakEvenDailyCalls =
    exactBreakEvenDailyCalls !== null ? Math.ceil(exactBreakEvenDailyCalls) : null;

  const explicitExtraCost = explicitTotal - standardTotal;
  const explicitMoreExpensiveThanStandard = !belowExplicitThreshold && explicitExtraCost > 0.0001;

  const bestStrategy = strategies.reduce((best, item) =>
    item.monthlyTotal < best.monthlyTotal ? item : best
  );
  const realtimeStrategies = [standard, implicit, explicit];
  const bestRealtimeStrategy = realtimeStrategies.reduce((best, item) =>
    item.monthlyTotal < best.monthlyTotal ? item : best
  );

  // Build curve points covering both current dailyCalls and break-even point nicely
  const targetMax = Math.max(
    inputs.dailyCalls * 1.45,
    breakEvenDailyCalls !== null ? breakEvenDailyCalls * 2.1 : 120,
    60
  );
  const chartMaxDailyCalls = Math.min(5_500, roundNiceCeiling(targetMax));

  const xSet = new Set<number>([1, inputs.dailyCalls, chartMaxDailyCalls]);
  if (breakEvenDailyCalls !== null && breakEvenDailyCalls <= chartMaxDailyCalls) {
    xSet.add(breakEvenDailyCalls);
  }
  const segments = 32;
  for (let i = 1; i < segments; i += 1) {
    xSet.add(Math.max(1, Math.round((chartMaxDailyCalls * i) / segments)));
  }

  const curvePoints: CostCurvePoint[] = Array.from(xSet)
    .sort((a, b) => a - b)
    .map((calls) => {
      const totals = computeStrategyTotalsForDailyCalls(
        model,
        inputs.staticTokens,
        calls,
        inputs.cacheTtlHours
      );
      return {
        dailyCalls: calls,
        standard: totals.standard,
        implicit: totals.implicit,
        explicit: totals.explicit,
        batch: totals.batch,
      };
    });

  return {
    model,
    inputs,
    monthlyCalls,
    strategies,
    standard,
    implicit,
    explicit,
    batch,
    bestStrategy,
    bestRealtimeStrategy,
    belowImplicitThreshold,
    belowExplicitThreshold,
    explicitMoreExpensiveThanStandard,
    explicitExtraCost,
    exactBreakEvenDailyCalls,
    breakEvenDailyCalls,
    curvePoints,
    chartMaxDailyCalls,
  };
}

export function formatUsd(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1000) {
    return `${sign}$${abs.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (abs >= 1) {
    return `${sign}$${abs.toFixed(2)}`;
  }
  if (abs >= 0.01) {
    return `${sign}$${abs.toFixed(3)}`;
  }
  return `${sign}$${abs.toFixed(4)}`;
}

export function formatCompactUsd(amount: number): string {
  if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}k`;
  if (amount >= 100) return `$${Math.round(amount)}`;
  if (amount >= 10) return `$${amount.toFixed(0)}`;
  if (amount >= 1) return `$${amount.toFixed(1)}`;
  return `$${amount.toFixed(2)}`;
}

export function generateCh5PythonSnippet(
  model: GeminiModelSpec,
  inputs: Ch5InputsConfig
): string {
  const ttlSeconds = inputs.cacheTtlHours * 3600;
  const repeatCount = Math.max(1, Math.round(inputs.staticTokens / 16));
  const belowThreshold = inputs.staticTokens < model.explicitCacheMinTokens;

  const thresholdWarning = belowThreshold
    ? `# 注意：目前設定 ${inputs.staticTokens.toLocaleString('en-US')} tokens 低於 ${model.id} 門檻 ${model.explicitCacheMinTokens.toLocaleString('en-US')} tokens！\n`
    : '';

  return `${thresholdWarning}from google import genai
from google.genai import types

client = genai.Client()
MODEL_ID = "${model.id}"

# 模擬固定前綴文件（實務上請替換為系統手冊、法規條文或程式庫摘要）
large_doc = "長篇技術手冊與系統規範內容。" * ${repeatCount}  # 約 ${inputs.staticTokens.toLocaleString('en-US')} tokens

# 1) 送出快取前先用 count_tokens 驗證是否跨越最低門檻（${model.explicitCacheMinTokens.toLocaleString('en-US')} tokens）
token_info = client.models.count_tokens(
    model=MODEL_ID,
    contents=[large_doc],
)
print("前綴 Token 數：", token_info.total_tokens)

# 2) 建立顯式快取（會立即開始依 TTL 計收每小時儲存費 $${model.cacheStoragePer1MPerHour.toFixed(2)} / 1M tokens / hr）
cache = client.caches.create(
    model=MODEL_ID,
    config=types.CreateCachedContentConfig(
        display_name="handbook_prefix_cache",
        system_instruction="嚴格依據快取文件條文作答，若查無依據請明確說明。",
        contents=[large_doc],
        ttl="${ttlSeconds}s",  # 存活 ${inputs.cacheTtlHours} 小時（每日呼叫預估 ${inputs.dailyCalls.toLocaleString('en-US')} 次）
    ),
)
print("已建立快取：", cache.name)

try:
    # 3) 後續呼叫僅傳入動態問題與 cached_content 名稱
    response = client.models.generate_content(
        model=MODEL_ID,
        contents="請條列第三章的安全部署檢核清單。",
        config=types.GenerateContentConfig(
            cached_content=cache.name,
            max_output_tokens=${OUTPUT_TOKENS_PER_CALL},
        ),
    )
    print(response.text)
    print("用量統計：", response.usage_metadata)
finally:
    # 4) 任務結束務必主動刪除快取，避免低頻閒置期間持續產生儲存費
    client.caches.delete(name=cache.name)
    print("已清除快取：", cache.name)`;
}

export function generateBatchJsonlSnippet(
  model: GeminiModelSpec,
  inputs: Ch5InputsConfig
): string {
  const sampleCacheName = 'cachedContents/handbook-prefix-001';
  return `{"key": "req-001", "request": {"cachedContent": "${sampleCacheName}", "contents": [{"parts": [{"text": "彙整第一章重點，限 300 字。"}]}]}}
{"key": "req-002", "request": {"cachedContent": "${sampleCacheName}", "contents": [{"parts": [{"text": "列出第二章與 SLA 相關的條款。"}]}]}}
{"key": "req-003", "request": {"contents": [{"parts": [{"text": "一般離線批次任務（未掛載 cachedContent 仍享 50% 折扣）。"}]}]}}

# 透過 google-genai SDK 送出（模型：${model.id}，預估月處理量：${(inputs.dailyCalls * DAYS_PER_MONTH).toLocaleString('en-US')} 筆）
# uploaded = client.files.upload(file="batch_requests.jsonl", config=types.UploadFileConfig(mime_type="jsonl"))
# batch_job = client.batches.create(model="${model.id}", src=uploaded.name)`;
}
