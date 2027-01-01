import { WarningOctagon } from '@phosphor-icons/react';

interface BreakItToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
  consequence?: string;
}

export function BreakItToggle({
  checked,
  onChange,
  label,
  description,
  consequence,
}: BreakItToggleProps) {
  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        checked
          ? 'border-danger/60 bg-danger/10'
          : 'border-border bg-muted/50 hover:border-warning/50'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <WarningOctagon
              size={18}
              weight={checked ? 'fill' : 'duotone'}
              className={checked ? 'text-danger' : 'text-warning'}
              aria-hidden="true"
            />
            <span className="font-mono text-sm font-semibold text-fg">{label}</span>
            {checked && (
              <span className="rounded bg-danger/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-danger uppercase">
                已觸發故障
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-fg-muted">{description}</p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
            checked
              ? 'border-danger bg-danger'
              : 'border-border bg-surface'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
              checked ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {checked && consequence && (
        <div className="mt-3 rounded-lg border border-danger/40 bg-bg/60 px-3 py-2 text-xs leading-relaxed text-fg">
          <span className="font-semibold text-danger">因果後果：</span>
          {consequence}
        </div>
      )}
    </div>
  );
}
