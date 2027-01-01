import { DEFAULT_LIVE_MODEL } from '../config/models';
import type {
  GeminiCallOutcome,
  GeminiContent,
  GeminiFunctionCall,
  GeminiGenerateRequest,
  GeminiGroundingMetadata,
  GeminiUsageMetadata,
} from '../types/gemini';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

interface RawCandidatePart {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: {
    name?: string;
    args?: Record<string, unknown>;
  };
}

interface RawGenerateResponse {
  candidates?: Array<{
    content?: {
      role?: 'model';
      parts?: RawCandidatePart[];
    };
    finishReason?: string;
    groundingMetadata?: GeminiGroundingMetadata;
  }>;
  usageMetadata?: GeminiUsageMetadata;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function formatHttpError(status: number, apiMessage?: string): string {
  if (status === 400) {
    return apiMessage
      ? `請求參數錯誤（400）：${apiMessage}`
      : '請求參數錯誤（400），請檢查模型名稱或 Schema 設定。';
  }
  if (status === 401 || status === 403) {
    return 'API Key 無效或權限不足（401/403），請確認金鑰已啟用 Gemini API。';
  }
  if (status === 404) {
    return '找不到指定的模型端點（404），請改用 gemini-2.5-flash 或 gemini-2.5-pro。';
  }
  if (status === 429) {
    return '已達 API 呼叫頻率或免費額度上限（429），請稍後再試或切換回 Mock Mode。';
  }
  return apiMessage ? `API 錯誤（${status}）：${apiMessage}` : `API 呼叫失敗（HTTP ${status}）。`;
}

export async function generateGeminiContent(
  request: GeminiGenerateRequest
): Promise<GeminiCallOutcome> {
  const startTime = performance.now();
  const apiKey = request.apiKey.trim();

  if (!apiKey) {
    return {
      ok: false,
      error: '尚未提供 Gemini API Key，請先於右上角設定金鑰或切換回 Mock Mode。',
      latencyMs: 0,
    };
  }

  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(request.model)}:generateContent`;

  const generationConfig: Record<string, unknown> = {};
  if (typeof request.temperature === 'number') generationConfig.temperature = request.temperature;
  if (typeof request.topP === 'number') generationConfig.topP = request.topP;
  if (typeof request.maxOutputTokens === 'number') {
    generationConfig.maxOutputTokens = request.maxOutputTokens;
  }
  if (request.thinkingConfig) {
    generationConfig.thinkingConfig = request.thinkingConfig;
  }
  if (request.responseMimeType) {
    generationConfig.responseMimeType = request.responseMimeType;
  }
  if (request.responseSchema) {
    generationConfig.responseSchema = request.responseSchema;
  }

  const body: Record<string, unknown> = {
    contents: request.contents,
  };

  if (request.systemInstruction?.trim()) {
    body.systemInstruction = {
      parts: [{ text: request.systemInstruction.trim() }],
    };
  }
  if (Object.keys(generationConfig).length > 0) {
    body.generationConfig = generationConfig;
  }
  if (request.tools && request.tools.length > 0) {
    body.tools = request.tools;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: request.signal,
    });

    const latencyMs = Math.round(performance.now() - startTime);
    const data = (await res.json().catch(() => ({}))) as RawGenerateResponse;

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: formatHttpError(res.status, data.error?.message),
        latencyMs,
      };
    }

    const candidate = data.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];

    const thoughtChunks: string[] = [];
    const textChunks: string[] = [];
    const functionCalls: GeminiFunctionCall[] = [];

    for (const part of parts) {
      if (part.thought && typeof part.text === 'string') {
        thoughtChunks.push(part.text);
      } else if (typeof part.text === 'string') {
        textChunks.push(part.text);
      }
      if (part.functionCall?.name) {
        functionCalls.push({
          name: part.functionCall.name,
          args: part.functionCall.args ?? {},
        });
      }
    }

    // Preserve complete model content including thoughtSignature for multi-turn continuation
    const rawModelContent: GeminiContent | undefined = candidate?.content
      ? {
          role: 'model',
          parts: parts.map((p) => ({
            ...(p.text !== undefined ? { text: p.text } : {}),
            ...(p.thought !== undefined ? { thought: p.thought } : {}),
            ...(p.thoughtSignature !== undefined ? { thoughtSignature: p.thoughtSignature } : {}),
            ...(p.functionCall?.name
              ? {
                  functionCall: {
                    name: p.functionCall.name,
                    args: p.functionCall.args ?? {},
                  },
                }
              : {}),
          })),
        }
      : undefined;

    return {
      ok: true,
      text: textChunks.join('\n').trim(),
      thoughtSummary: thoughtChunks.join('\n').trim(),
      functionCalls,
      rawModelContent,
      usageMetadata: data.usageMetadata,
      groundingMetadata: candidate?.groundingMetadata,
      finishReason: candidate?.finishReason,
      latencyMs,
      rawResponse: data,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startTime);
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, error: '已取消本次 API 請求。', latencyMs };
    }
    const message = err instanceof Error ? err.message : '網路連線失敗';
    return {
      ok: false,
      error: `無法連線至 Gemini REST API：${message}`,
      latencyMs,
    };
  }
}

export async function testApiKeyConnection(
  apiKey: string,
  model = DEFAULT_LIVE_MODEL
): Promise<{ ok: true; latencyMs: number; model: string } | { ok: false; error: string }> {
  const outcome = await generateGeminiContent({
    apiKey,
    model,
    contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
    maxOutputTokens: 8,
    temperature: 0,
  });

  if (!outcome.ok) {
    return { ok: false, error: outcome.error };
  }
  return { ok: true, latencyMs: outcome.latencyMs, model };
}
