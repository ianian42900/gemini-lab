export interface GeminiModelSpec {
  id: string;
  label: string;
  family: '2.5' | '3.x';
  tier: 'flash' | 'pro';
  status: 'stable' | 'preview';
  contextWindow: number;
  maxOutputTokens: number;
  thinkingParam: 'thinking_budget' | 'thinking_level';
  supportsLiveBrowser: boolean;
  /** USD per 1M tokens (educational reference baseline) */
  inputPricePer1M: number;
  outputPricePer1M: number;
  cachedInputPricePer1M: number;
  cacheStoragePer1MPerHour: number;
  implicitCacheMinTokens: number;
  explicitCacheMinTokens: number;
  batchDiscountFactor: number;
  avgBaseLatencyMs: number;
  note: string;
}

export const GEMINI_MODELS: GeminiModelSpec[] = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash',
    family: '2.5',
    tier: 'flash',
    status: 'stable',
    contextWindow: 1_048_576,
    maxOutputTokens: 65_536,
    thinkingParam: 'thinking_budget',
    supportsLiveBrowser: true,
    inputPricePer1M: 0.3,
    outputPricePer1M: 2.5,
    cachedInputPricePer1M: 0.03,
    cacheStoragePer1MPerHour: 1.0,
    implicitCacheMinTokens: 2048,
    explicitCacheMinTokens: 2048,
    batchDiscountFactor: 0.5,
    avgBaseLatencyMs: 650,
    note: '預設穩定主力：支援 thinking_budget、Implicit Caching（門檻 2,048 tokens）與高性價比多模態處理。',
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    family: '2.5',
    tier: 'pro',
    status: 'stable',
    contextWindow: 1_048_576,
    maxOutputTokens: 65_536,
    thinkingParam: 'thinking_budget',
    supportsLiveBrowser: true,
    inputPricePer1M: 1.25,
    outputPricePer1M: 10.0,
    cachedInputPricePer1M: 0.125,
    cacheStoragePer1MPerHour: 4.5,
    implicitCacheMinTokens: 2048,
    explicitCacheMinTokens: 2048,
    batchDiscountFactor: 0.5,
    avgBaseLatencyMs: 1450,
    note: '複雜推理與跨檔案分析首選；顯式快取每小時儲存費較高，須精算呼叫頻率臨界點。',
  },
  {
    id: 'gemini-3-flash',
    label: 'Gemini 3 Flash（對照）',
    family: '3.x',
    tier: 'flash',
    status: 'preview',
    contextWindow: 1_048_576,
    maxOutputTokens: 65_536,
    thinkingParam: 'thinking_level',
    supportsLiveBrowser: false,
    inputPricePer1M: 1.5,
    outputPricePer1M: 7.5,
    cachedInputPricePer1M: 0.15,
    cacheStoragePer1MPerHour: 1.5,
    implicitCacheMinTokens: 4096,
    explicitCacheMinTokens: 4096,
    batchDiscountFactor: 0.5,
    avgBaseLatencyMs: 780,
    note: 'Gemini 3.x 新世代對照：改採 thinking_level（LOW / MEDIUM / HIGH），快取門檻提升至 4,096 tokens。',
  },
  {
    id: 'gemini-3.1-pro-preview',
    label: 'Gemini 3.1 Pro Preview（對照）',
    family: '3.x',
    tier: 'pro',
    status: 'preview',
    contextWindow: 1_048_576,
    maxOutputTokens: 65_536,
    thinkingParam: 'thinking_level',
    supportsLiveBrowser: false,
    inputPricePer1M: 2.0,
    outputPricePer1M: 12.0,
    cachedInputPricePer1M: 0.2,
    cacheStoragePer1MPerHour: 4.5,
    implicitCacheMinTokens: 4096,
    explicitCacheMinTokens: 4096,
    batchDiscountFactor: 0.5,
    avgBaseLatencyMs: 1650,
    note: 'Preview 世代對照：Prompt > 200K tokens 時採階梯費率；教學範例建議優先以 2.5 穩定版執行。',
  },
];

export const DEFAULT_LIVE_MODEL = 'gemini-2.5-flash';

export function getModelSpec(modelId: string): GeminiModelSpec {
  return GEMINI_MODELS.find((m) => m.id === modelId) ?? GEMINI_MODELS[0];
}
