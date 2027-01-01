import {
  CheckCircle,
  Eye,
  EyeSlash,
  Key,
  ShieldCheck,
  Trash,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { DEFAULT_LIVE_MODEL } from '../../config/models';
import { testApiKeyConnection } from '../../services/geminiClient';
import { useAppStore } from '../../store/AppStoreContext';

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
}

export function ApiKeyModal({ open, onClose }: ApiKeyModalProps) {
  const { apiKey, hasApiKey, setApiKey, clearApiKey, runMode, setRunMode } = useAppStore();
  const [draft, setDraft] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(apiKey);
      setFeedback(null);
      setShowKey(false);
    }
  }, [open, apiKey]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleTest = async () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setFeedback({ kind: 'err', text: '請先輸入 Gemini API Key。' });
      return;
    }
    setTesting(true);
    setFeedback(null);
    const result = await testApiKeyConnection(trimmed, DEFAULT_LIVE_MODEL);
    setTesting(false);
    if (result.ok) {
      setFeedback({
        kind: 'ok',
        text: `連線成功！模型 ${result.model} 回應延遲 ${result.latencyMs} ms。`,
      });
    } else {
      setFeedback({ kind: 'err', text: result.error });
    }
  };

  const handleSaveLive = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setFeedback({ kind: 'err', text: '請輸入有效金鑰，或點擊下方清除並切回 Mock Mode。' });
      return;
    }
    setApiKey(trimmed, true);
    onClose();
  };

  const handleClear = () => {
    clearApiKey();
    setDraft('');
    setFeedback({ kind: 'ok', text: '已從 sessionStorage 銷毀金鑰並切回離線 Mock Mode。' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/35 bg-accent/15 text-accent">
              <Key size={19} weight="duotone" aria-hidden="true" />
            </span>
            <div>
              <h2 id="api-key-modal-title" className="font-mono text-base font-bold text-fg">
                API Key 與 Live Mode 設定
              </h2>
              <p className="text-xs text-fg-muted">
                供 Ch 2、Ch 3、Ch 4 直接實測 Gemini REST API v1beta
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

        {/* Security callout */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-info/35 bg-info/10 p-3.5 text-xs leading-relaxed text-fg">
          <ShieldCheck size={18} weight="duotone" className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
          <div>
            <strong className="text-info">金鑰安全保證：</strong>
            金鑰僅存於此分頁的 <code className="rounded bg-bg/70 px-1 py-0.5">sessionStorage</code>，
            <strong>關閉分頁即自動銷毀</strong>；不會寫入 <code className="rounded bg-bg/70 px-1 py-0.5">localStorage</code>、
            不會包含在匯出 JSON 中，連線時透過 HTTP Header <code className="rounded bg-bg/70 px-1 py-0.5">x-goog-api-key</code> 直連 Google API。
          </div>
        </div>

        {/* Input */}
        <div className="mt-4 space-y-2">
          <label htmlFor="gemini-api-key-input" className="block text-xs font-semibold text-fg">
            Gemini API Key（選填，免 Key 亦可完整體驗 Mock Mode）
          </label>
          <div className="relative flex items-center">
            <input
              id="gemini-api-key-input"
              type={showKey ? 'text' : 'password'}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="貼上你的 AIza... 金鑰"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-xl border border-border bg-muted/80 py-2.5 pr-11 pl-3.5 font-mono text-sm text-fg placeholder:text-fg-muted/60 focus:border-info focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? '隱藏金鑰' : '顯示金鑰'}
              className="absolute right-2 rounded-lg p-1.5 text-fg-muted hover:text-fg"
            >
              {showKey ? <EyeSlash size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
              feedback.kind === 'ok'
                ? 'border-accent/40 bg-accent/10 text-accent'
                : 'border-danger/40 bg-danger/10 text-danger'
            }`}
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle size={15} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <WarningCircle size={15} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Current mode quick toggle */}
        {hasApiKey && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs">
            <span className="text-fg-muted">目前執行模式</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setRunMode('mock')}
                className={`rounded-lg px-2.5 py-1 font-mono font-medium transition-colors ${
                  runMode === 'mock'
                    ? 'bg-info text-bg'
                    : 'bg-surface text-fg-muted hover:text-fg'
                }`}
              >
                Mock
              </button>
              <button
                type="button"
                onClick={() => setRunMode('live')}
                className={`rounded-lg px-2.5 py-1 font-mono font-medium transition-colors ${
                  runMode === 'live'
                    ? 'bg-accent text-on-accent'
                    : 'bg-surface text-fg-muted hover:text-fg'
                }`}
              >
                Live
              </button>
            </div>
          </div>
        )}

        {/* Footer buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-4">
          <button
            type="button"
            onClick={handleClear}
            disabled={!hasApiKey && !draft}
            className="inline-flex items-center gap-1.5 rounded-xl border border-danger/35 bg-danger/10 px-3 py-2 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-40"
          >
            <Trash size={14} aria-hidden="true" />
            清除金鑰
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing}
              className="rounded-xl border border-border bg-muted px-3.5 py-2 text-xs font-semibold text-fg hover:border-info/50 disabled:opacity-50"
            >
              {testing ? '測試中…' : '測試連線'}
            </button>
            <button
              type="button"
              onClick={handleSaveLive}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-on-accent hover:opacity-90"
            >
              儲存並啟用 Live
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
