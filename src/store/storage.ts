import type { ChapterId } from '../config/curriculum';
import { DEFAULT_LIVE_MODEL } from '../config/models';
import type {
  ImportValidationResult,
  PersistedLabState,
  RunMode,
} from '../types/state';

export const LOCAL_STORAGE_KEY = 'gemini_lab_state_v1';
export const SESSION_API_KEY = 'gemini_lab_api_key';
export const SESSION_RUN_MODE = 'gemini_lab_run_mode';

const CHAPTER_IDS: ChapterId[] = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6'];

export function createDefaultState(): PersistedLabState {
  return {
    version: 1,
    theme: 'dark',
    lastVisitedRoute: '#overview',
    completedChapters: {
      ch1: false,
      ch2: false,
      ch3: false,
      ch4: false,
      ch5: false,
      ch6: false,
    },
    chapterNotes: {
      ch1: '',
      ch2: '',
      ch3: '',
      ch4: '',
      ch5: '',
      ch6: '',
    },
    labConfigs: {
      ch1ScenarioId: 'financial-reports',
      ch2Params: {
        model: DEFAULT_LIVE_MODEL,
        temperature: 0.4,
        topP: 0.9,
        maxOutputTokens: 1024,
        thinkingBudget: 1024,
        breakNoSystem: false,
        breakHighTemp: false,
      },
      ch3Mode: 'pydantic_schema',
      ch4ScenarioId: 'fx-compound',
      ch5Inputs: {
        modelId: DEFAULT_LIVE_MODEL,
        staticTokens: 32000,
        dailyCalls: 120,
        cacheTtlHours: 6,
      },
      ch6Blueprint: {
        agents: ['planner', 'executor', 'reviewer'],
        mcpTools: ['read_repo', 'search_docs'],
        skillTriggers: ['on_schema_change'],
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function sanitizeString(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, fallback: string[], maxItems: number): string[] {
  if (!Array.isArray(value)) return fallback;
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.slice(0, 64));
}

function normalizePersistedState(raw: Record<string, unknown>): PersistedLabState {
  const defaults = createDefaultState();

  const completedChapters = { ...defaults.completedChapters };
  if (isPlainObject(raw.completedChapters)) {
    for (const id of CHAPTER_IDS) {
      if (typeof raw.completedChapters[id] === 'boolean') {
        completedChapters[id] = raw.completedChapters[id];
      }
    }
  }

  const chapterNotes = { ...defaults.chapterNotes };
  if (isPlainObject(raw.chapterNotes)) {
    for (const id of CHAPTER_IDS) {
      chapterNotes[id] = sanitizeString(raw.chapterNotes[id], '', 20000);
    }
  }

  const labConfigs = { ...defaults.labConfigs };
  if (isPlainObject(raw.labConfigs)) {
    const rawLabs = raw.labConfigs;
    labConfigs.ch1ScenarioId = sanitizeString(
      rawLabs.ch1ScenarioId,
      defaults.labConfigs.ch1ScenarioId,
      64
    );

    if (isPlainObject(rawLabs.ch2Params)) {
      const p = rawLabs.ch2Params;
      labConfigs.ch2Params = {
        model: sanitizeString(p.model, defaults.labConfigs.ch2Params.model, 64),
        temperature: clampNumber(p.temperature, defaults.labConfigs.ch2Params.temperature, 0, 2),
        topP: clampNumber(p.topP, defaults.labConfigs.ch2Params.topP, 0, 1),
        maxOutputTokens: Math.round(
          clampNumber(p.maxOutputTokens, defaults.labConfigs.ch2Params.maxOutputTokens, 64, 8192)
        ),
        thinkingBudget: Math.round(
          clampNumber(p.thinkingBudget, defaults.labConfigs.ch2Params.thinkingBudget, 0, 24576)
        ),
        breakNoSystem:
          typeof p.breakNoSystem === 'boolean'
            ? p.breakNoSystem
            : defaults.labConfigs.ch2Params.breakNoSystem,
        breakHighTemp:
          typeof p.breakHighTemp === 'boolean'
            ? p.breakHighTemp
            : defaults.labConfigs.ch2Params.breakHighTemp,
      };
    }

    if (rawLabs.ch3Mode === 'prompt_only' || rawLabs.ch3Mode === 'pydantic_schema') {
      labConfigs.ch3Mode = rawLabs.ch3Mode;
    }

    labConfigs.ch4ScenarioId = sanitizeString(
      rawLabs.ch4ScenarioId,
      defaults.labConfigs.ch4ScenarioId,
      64
    );

    if (isPlainObject(rawLabs.ch5Inputs)) {
      const c = rawLabs.ch5Inputs;
      labConfigs.ch5Inputs = {
        modelId: sanitizeString(c.modelId, defaults.labConfigs.ch5Inputs.modelId, 64),
        staticTokens: Math.round(
          clampNumber(c.staticTokens, defaults.labConfigs.ch5Inputs.staticTokens, 512, 500000)
        ),
        dailyCalls: Math.round(
          clampNumber(c.dailyCalls, defaults.labConfigs.ch5Inputs.dailyCalls, 1, 50000)
        ),
        cacheTtlHours: Math.round(
          clampNumber(c.cacheTtlHours, defaults.labConfigs.ch5Inputs.cacheTtlHours, 1, 24)
        ),
      };
    }

    if (isPlainObject(rawLabs.ch6Blueprint)) {
      const b = rawLabs.ch6Blueprint;
      labConfigs.ch6Blueprint = {
        agents: sanitizeStringArray(b.agents, defaults.labConfigs.ch6Blueprint.agents, 8),
        mcpTools: sanitizeStringArray(b.mcpTools, defaults.labConfigs.ch6Blueprint.mcpTools, 12),
        skillTriggers: sanitizeStringArray(
          b.skillTriggers,
          defaults.labConfigs.ch6Blueprint.skillTriggers,
          10
        ),
      };
    }
  }

  const theme = raw.theme === 'light' ? 'light' : 'dark';
  const lastVisitedRoute =
    typeof raw.lastVisitedRoute === 'string' && raw.lastVisitedRoute.startsWith('#')
      ? raw.lastVisitedRoute.slice(0, 80)
      : '#overview';
  const updatedAt =
    typeof raw.updatedAt === 'string' && raw.updatedAt.length > 0
      ? raw.updatedAt.slice(0, 40)
      : new Date().toISOString();

  return {
    version: 1,
    theme,
    lastVisitedRoute,
    completedChapters,
    chapterNotes,
    labConfigs,
    updatedAt,
  };
}

export function loadPersistedState(): PersistedLabState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) return createDefaultState();
    return normalizePersistedState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function savePersistedState(state: PersistedLabState): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, exportStateToJson(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

/**
 * Exports strictly whitelisted learning state.
 * Never includes sessionStorage items or API keys.
 */
export function exportStateToJson(state: PersistedLabState): string {
  const payload: PersistedLabState = {
    version: 1,
    theme: state.theme,
    lastVisitedRoute: state.lastVisitedRoute,
    completedChapters: {
      ch1: Boolean(state.completedChapters.ch1),
      ch2: Boolean(state.completedChapters.ch2),
      ch3: Boolean(state.completedChapters.ch3),
      ch4: Boolean(state.completedChapters.ch4),
      ch5: Boolean(state.completedChapters.ch5),
      ch6: Boolean(state.completedChapters.ch6),
    },
    chapterNotes: {
      ch1: state.chapterNotes.ch1 ?? '',
      ch2: state.chapterNotes.ch2 ?? '',
      ch3: state.chapterNotes.ch3 ?? '',
      ch4: state.chapterNotes.ch4 ?? '',
      ch5: state.chapterNotes.ch5 ?? '',
      ch6: state.chapterNotes.ch6 ?? '',
    },
    labConfigs: state.labConfigs,
    updatedAt: state.updatedAt,
  };
  return JSON.stringify(payload, null, 2);
}

export function validateAndParseImportJson(raw: string): ImportValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: '請先貼上要匯入的 JSON 字串。' };
  }
  if (trimmed.length > 250_000) {
    return { ok: false, error: 'JSON 內容過大（超過 250 KB 上限），請確認檔案來源。' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const message = err instanceof Error ? err.message : '語法錯誤';
    return { ok: false, error: `JSON 解析失敗：${message}` };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: '匯入資料必須是 JSON 物件（{ ... }）。' };
  }

  if (parsed.version !== 1) {
    return {
      ok: false,
      error: `不支援的資料版本：${String(parsed.version ?? '未提供')}（目前僅支援 version: 1）。`,
    };
  }

  if ('apiKey' in parsed || 'gemini_lab_api_key' in parsed) {
    return {
      ok: false,
      error: '安全攔截：偵測到金鑰欄位，進度同步檔禁止包含 API Key。',
    };
  }

  const normalized = normalizePersistedState(parsed);
  const completedCount = CHAPTER_IDS.filter((id) => normalized.completedChapters[id]).length;
  const notesCount = CHAPTER_IDS.filter((id) => normalized.chapterNotes[id].trim().length > 0).length;

  return {
    ok: true,
    state: normalized,
    summary: {
      completedCount,
      notesCount,
      updatedAt: normalized.updatedAt,
    },
  };
}

export function loadSessionApiKey(): string {
  try {
    return window.sessionStorage.getItem(SESSION_API_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveSessionApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      window.sessionStorage.removeItem(SESSION_API_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_API_KEY, trimmed);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function loadSessionRunMode(hasKey: boolean): RunMode {
  if (!hasKey) return 'mock';
  try {
    const stored = window.sessionStorage.getItem(SESSION_RUN_MODE);
    return stored === 'live' ? 'live' : 'mock';
  } catch {
    return 'mock';
  }
}

export function saveSessionRunMode(mode: RunMode): void {
  try {
    window.sessionStorage.setItem(SESSION_RUN_MODE, mode);
  } catch {
    // Ignore storage access errors
  }
}
