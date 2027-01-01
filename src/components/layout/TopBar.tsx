import {
  ArrowsLeftRight,
  Key,
  List,
  Moon,
  SidebarSimple,
  Sun,
} from '@phosphor-icons/react';
import { CHAPTER_MAP, type RouteId } from '../../config/curriculum';
import { useAppStore } from '../../store/AppStoreContext';
import { ModeBadge } from '../common/ModeBadge';

interface TopBarProps {
  activeRoute: RouteId;
  sidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
  onOpenMobileMenu: () => void;
  onOpenApiKeyModal: () => void;
  onOpenSyncModal: () => void;
}

export function TopBar({
  activeRoute,
  sidebarCollapsed,
  onToggleSidebarCollapse,
  onOpenMobileMenu,
  onOpenApiKeyModal,
  onOpenSyncModal,
}: TopBarProps) {
  const { theme, toggleTheme, runMode, setRunMode, hasApiKey } = useAppStore();
  const activeChapter = activeRoute === 'overview' ? null : CHAPTER_MAP[activeRoute];

  const handleToggleMode = () => {
    if (runMode === 'mock') {
      if (!hasApiKey) {
        onOpenApiKeyModal();
        return;
      }
      setRunMode('live');
    } else {
      setRunMode('mock');
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-sm md:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Mobile drawer button */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="開啟課程目錄"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-fg hover:border-info/50 lg:hidden"
        >
          <List size={18} aria-hidden="true" />
        </button>

        {/* Desktop collapse button */}
        <button
          type="button"
          onClick={onToggleSidebarCollapse}
          aria-label={sidebarCollapsed ? '展開側邊欄' : '收合側邊欄'}
          className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-fg-muted hover:border-info/50 hover:text-fg lg:inline-flex"
        >
          <SidebarSimple size={18} aria-hidden="true" />
        </button>

        {/* Breadcrumb */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-fg-muted">
            <span className="font-mono">gemini-lab</span>
            <span aria-hidden="true">/</span>
            <span className="truncate font-mono text-info">
              {activeChapter ? activeChapter.number : 'OVERVIEW'}
            </span>
          </div>
          <div className="truncate text-sm font-semibold text-fg">
            {activeChapter ? activeChapter.shortTitle : '學習總覽儀表板'}
          </div>
        </div>
      </div>

      {/* Right actions */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={handleToggleMode}
          aria-label={runMode === 'mock' ? '切換至 Live 實測模式' : '切換回 Mock 離線模擬模式'}
          className="hidden rounded-full transition-opacity hover:opacity-90 sm:inline-flex"
        >
          <ModeBadge mode={runMode} />
        </button>

        <button
          type="button"
          onClick={onOpenApiKeyModal}
          className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-2.5 text-xs font-medium text-fg transition-colors hover:border-info/50"
          aria-label="設定 Gemini API Key（僅存於 sessionStorage）"
        >
          <Key size={15} weight="duotone" className={hasApiKey ? 'text-accent' : 'text-fg-muted'} aria-hidden="true" />
          <span className="hidden md:inline">API Key</span>
          {hasApiKey && (
            <span
              className="h-2 w-2 rounded-full bg-accent"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSyncModal}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-2.5 text-xs font-medium text-fg transition-colors hover:border-info/50"
          aria-label="匯出或匯入學習進度 JSON"
        >
          <ArrowsLeftRight size={15} weight="duotone" className="text-info" aria-hidden="true" />
          <span className="hidden md:inline">匯出／匯入進度</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? '切換為淺色主題' : '切換為深色主題'}
          title={theme === 'dark' ? '切換為淺色主題' : '切換為深色主題'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted/60 text-fg transition-colors hover:border-info/50"
        >
          {theme === 'dark' ? (
            <Sun size={17} weight="duotone" className="text-warning" aria-hidden="true" />
          ) : (
            <Moon size={17} weight="duotone" className="text-thinking" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
