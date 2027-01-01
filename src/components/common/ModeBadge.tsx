import { Cpu, Lightning } from '@phosphor-icons/react';
import type { RunMode } from '../../types/state';

interface ModeBadgeProps {
  mode: RunMode;
  compact?: boolean;
}

export function ModeBadge({ mode, compact = false }: ModeBadgeProps) {
  if (mode === 'live') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent whitespace-nowrap"
        title="目前為實測模式（Live Mode），將透過 sessionStorage 內的金鑰直連 Gemini REST API"
      >
        <Lightning size={13} weight="fill" aria-hidden="true" />
        <span>{compact ? 'Live' : 'Live 實測模式'}</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-info/35 bg-info/10 px-2.5 py-0.5 text-xs font-medium text-info whitespace-nowrap"
      title="目前為離線高擬真模擬模式（Mock Mode），免 API Key 即可操作所有實驗"
    >
      <Cpu size={13} weight="duotone" aria-hidden="true" />
      <span>{compact ? 'Mock' : 'Mock 離線模擬'}</span>
    </span>
  );
}
