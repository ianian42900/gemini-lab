import type { ReactNode } from 'react';

type ViewportTone = 'default' | 'success' | 'danger' | 'warning' | 'info' | 'thinking';

interface ViewportSide {
  title: string;
  badge?: string;
  tone?: ViewportTone;
  content: ReactNode;
}

interface CompareViewportProps {
  left: ViewportSide;
  right: ViewportSide;
  className?: string;
}

const TONE_CLASSES: Record<ViewportTone, string> = {
  default: 'border-border bg-muted text-fg-muted',
  success: 'border-accent/40 bg-accent/15 text-accent',
  danger: 'border-danger/40 bg-danger/15 text-danger',
  warning: 'border-warning/40 bg-warning/15 text-warning',
  info: 'border-info/40 bg-info/15 text-info',
  thinking: 'border-thinking/40 bg-thinking/15 text-thinking',
};

const BORDER_CLASSES: Record<ViewportTone, string> = {
  default: 'border-border',
  success: 'border-accent/45',
  danger: 'border-danger/45',
  warning: 'border-warning/45',
  info: 'border-info/45',
  thinking: 'border-thinking/45',
};

export function CompareViewport({ left, right, className = '' }: CompareViewportProps) {
  const renderPane = (side: ViewportSide) => {
    const tone = side.tone ?? 'default';
    return (
      <div
        className={`flex min-w-0 flex-col overflow-hidden rounded-xl border bg-surface/70 ${BORDER_CLASSES[tone]}`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-muted/60 px-4 py-2.5">
          <span className="truncate font-mono text-xs font-semibold text-fg">{side.title}</span>
          {side.badge && (
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${TONE_CLASSES[tone]}`}
            >
              {side.badge}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 p-4 text-sm">{side.content}</div>
      </div>
    );
  };

  return (
    <div className={`grid grid-cols-1 gap-4 xl:grid-cols-2 ${className}`}>
      {renderPane(left)}
      {renderPane(right)}
    </div>
  );
}
