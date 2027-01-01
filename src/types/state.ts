import type { ChapterId } from '../config/curriculum';

export type ThemeMode = 'dark' | 'light';
export type RunMode = 'mock' | 'live';

export interface Ch2ParamsConfig {
  model: string;
  temperature: number;
  topP: number;
  maxOutputTokens: number;
  thinkingBudget: number;
  breakNoSystem: boolean;
  breakHighTemp: boolean;
}

export interface Ch5InputsConfig {
  modelId: string;
  staticTokens: number;
  dailyCalls: number;
  cacheTtlHours: number;
}

export interface Ch6BlueprintConfig {
  agents: string[];
  mcpTools: string[];
  skillTriggers: string[];
}

export interface LabConfigs {
  ch1ScenarioId: string;
  ch2Params: Ch2ParamsConfig;
  ch3Mode: 'prompt_only' | 'pydantic_schema';
  ch4ScenarioId: string;
  ch5Inputs: Ch5InputsConfig;
  ch6Blueprint: Ch6BlueprintConfig;
}

export interface PersistedLabState {
  version: 1;
  theme: ThemeMode;
  lastVisitedRoute: string;
  completedChapters: Record<ChapterId, boolean>;
  chapterNotes: Record<ChapterId, string>;
  labConfigs: LabConfigs;
  updatedAt: string;
}

export type ImportValidationResult =
  | {
      ok: true;
      state: PersistedLabState;
      summary: {
        completedCount: number;
        notesCount: number;
        updatedAt: string;
      };
    }
  | {
      ok: false;
      error: string;
    };
