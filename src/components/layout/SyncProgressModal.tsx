import {
  ArrowCounterClockwise,
  ArrowsLeftRight,
  Check,
  CheckCircle,
  Copy,
  DownloadSimple,
  UploadSimple,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../../store/AppStoreContext';
import { exportStateToJson, validateAndParseImportJson } from '../../store/storage';

interface SyncProgressModalProps {
  open: boolean;
  onClose: () => void;
}

export function SyncProgressModal({ open, onClose }: SyncProgressModalProps) {
  const { state, importPersistedState, resetProgress } = useAppStore();
  const [tab, setTab] = useState<'export' | 'import'>('export');
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [appliedMsg, setAppliedMsg] = useState<string | null>(null);

  const exportJson = useMemo(() => exportStateToJson(state), [state]);
  const importValidation = useMemo(
    () => (importText.trim() ? validateAndParseImportJson(importText) : null),
    [importText]
  );

  useEffect(() => {
    if (open) {
      setCopied(false);
      setConfirmReset(false);
      setAppliedMsg(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportJson);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = exportJson;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([exportJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gemini-lab-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyImport = () => {
    const res = validateAndParseImportJson(importText);
    if (!res.ok) return;
    importPersistedState(res.state);
    setAppliedMsg(
      `已成功匯入！還原 ${res.summary.completedCount} 個完成章節與 ${res.summary.notesCount} 份章節筆記。`
    );
    setImportText('');
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetProgress();
    setConfirmReset(false);
    setAppliedMsg('已重設本機學習進度與筆記（保留目前深淺主題）。');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-info/35 bg-info/15 text-info">
              <ArrowsLeftRight size={19} weight="duotone" aria-hidden="true" />
            </span>
            <div>
              <h2 id="sync-modal-title" className="font-mono text-base font-bold text-fg">
                匯出／匯入學習進度
              </h2>
              <p className="text-xs text-fg-muted">
                純前端 JSON 同步，跨裝置保留打勾狀態、筆記與模擬器設定（不含 API Key）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉視窗"
            className="rounded-lg p-1.5 text-fg-muted hover:bg-muted hover:text-fg"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex gap-2 border-b border-border pb-3" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'export'}
            onClick={() => setTab('export')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'export'
                ? 'bg-info/15 text-info border border-info/40'
                : 'border border-transparent text-fg-muted hover:bg-muted hover:text-fg'
            }`}
          >
            <DownloadSimple size={14} aria-hidden="true" />
            匯出 JSON
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'import'}
            onClick={() => setTab('import')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'import'
                ? 'bg-info/15 text-info border border-info/40'
                : 'border border-transparent text-fg-muted hover:bg-muted hover:text-fg'
            }`}
          >
            <UploadSimple size={14} aria-hidden="true" />
            匯入 JSON
          </button>
        </div>

        {appliedMsg && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-accent"
          >
            <CheckCircle size={15} weight="fill" aria-hidden="true" />
            <span>{appliedMsg}</span>
          </div>
        )}

        {tab === 'export' ? (
          <div className="mt-4 space-y-3">
            <textarea
              readOnly
              value={exportJson}
              rows={9}
              aria-label="匯出的學習進度 JSON"
              className="custom-scroll w-full rounded-xl border border-border bg-bg p-3 font-mono text-xs leading-5 text-fg focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-fg-muted">
                已自動排除 sessionStorage 中的任何敏感金鑰。
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-fg hover:border-info/50"
                >
                  <DownloadSimple size={14} aria-hidden="true" />
                  下載 .json
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent hover:opacity-90"
                >
                  {copied ? (
                    <>
                      <Check size={14} weight="bold" aria-hidden="true" />
                      已複製 JSON
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden="true" />
                      一鍵複製
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={8}
              placeholder='貼上先前匯出的 JSON 字串（需包含 "version": 1）…'
              aria-label="貼上欲匯入的 JSON 字串"
              className="custom-scroll w-full rounded-xl border border-border bg-muted/70 p-3 font-mono text-xs leading-5 text-fg placeholder:text-fg-muted/60 focus:border-info focus:outline-none"
            />

            {importValidation && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                  importValidation.ok
                    ? 'border-accent/40 bg-accent/10 text-accent'
                    : 'border-danger/40 bg-danger/10 text-danger'
                }`}
              >
                {importValidation.ok ? (
                  <>
                    <CheckCircle size={15} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      驗證通過：將載入 <strong>{importValidation.summary.completedCount}</strong> 個已完成章節與{' '}
                      <strong>{importValidation.summary.notesCount}</strong> 份章節筆記（覆蓋目前進度）。
                    </span>
                  </>
                ) : (
                  <>
                    <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{importValidation.error}</span>
                  </>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleReset}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                  confirmReset
                    ? 'border-danger bg-danger text-white'
                    : 'border-danger/35 bg-danger/10 text-danger hover:bg-danger/20'
                }`}
              >
                <ArrowCounterClockwise size={14} aria-hidden="true" />
                {confirmReset ? '再點一次確認重設' : '重設本機進度'}
              </button>

              <button
                type="button"
                disabled={!importValidation?.ok}
                onClick={handleApplyImport}
                className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-on-accent hover:opacity-90 disabled:opacity-40"
              >
                確認套用匯入
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
