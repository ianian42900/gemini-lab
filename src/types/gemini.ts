export interface GeminiFunctionCall {
  name: string;
  args: Record<string, unknown>;
}

export interface GeminiFunctionResponse {
  name: string;
  response: Record<string, unknown>;
}

export interface GeminiPart {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: GeminiFunctionCall;
  functionResponse?: GeminiFunctionResponse;
}

export interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export interface GeminiThinkingConfig {
  thinkingBudget?: number;
  thinkingLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
  includeThoughts?: boolean;
}

export interface GeminiTool {
  googleSearch?: Record<string, never>;
  codeExecution?: Record<string, never>;
  functionDeclarations?: Array<{
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  }>;
}

export interface GeminiGenerateRequest {
  apiKey: string;
  model: string;
  contents: GeminiContent[];
  systemInstruction?: string;
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
  thinkingConfig?: GeminiThinkingConfig;
  responseMimeType?: string;
  responseSchema?: Record<string, unknown>;
  tools?: GeminiTool[];
  signal?: AbortSignal;
}

export interface GeminiUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  cachedContentTokenCount?: number;
  totalTokenCount?: number;
}

export interface GeminiGroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

export interface GeminiGroundingMetadata {
  webSearchQueries?: string[];
  groundingChunks?: GeminiGroundingChunk[];
}

export interface GeminiGenerateResult {
  ok: true;
  text: string;
  thoughtSummary: string;
  functionCalls: GeminiFunctionCall[];
  rawModelContent?: GeminiContent;
  usageMetadata?: GeminiUsageMetadata;
  groundingMetadata?: GeminiGroundingMetadata;
  finishReason?: string;
  latencyMs: number;
  rawResponse: unknown;
}

export interface GeminiGenerateError {
  ok: false;
  status?: number;
  error: string;
  latencyMs: number;
}

export type GeminiCallOutcome = GeminiGenerateResult | GeminiGenerateError;
