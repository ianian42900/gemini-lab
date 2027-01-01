import { useState, type ReactNode } from 'react';
import type { RouteId } from '../../config/curriculum';
import { ApiKeyModal } from './ApiKeyModal';
import { SidebarNav } from './SidebarNav';
import { SyncProgressModal } from './SyncProgressModal';
import { TopBar } from './TopBar';

interface AppShellProps {
  activeRoute: RouteId;
  activeAnchor: string | null;
  onNavigate: (hash: string) => void;
  children: ReactNode;
}

export function AppShell({
  activeRoute,
  activeAnchor,
  onNavigate,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      {/* Skip link for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-info focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-bg"
      >
        跳至主要內容
      </a>

      {/* Desktop sticky sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0">
        <SidebarNav
          activeRoute={activeRoute}
          activeAnchor={activeAnchor}
          onNavigate={onNavigate}
          collapsed={sidebarCollapsed}
        />
      </div>

      {/* Mobile drawer overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="課程導覽選單">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full max-w-[85vw] shadow-2xl">
            <SidebarNav
              activeRoute={activeRoute}
              activeAnchor={activeAnchor}
              onNavigate={onNavigate}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeRoute={activeRoute}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebarCollapse={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenApiKeyModal={() => setApiKeyModalOpen(true)}
          onOpenSyncModal={() => setSyncModalOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 focus:outline-none md:px-8 md:py-8"
        >
          {children}
        </main>

        <footer className="border-t border-border/70 px-4 py-4 text-center text-xs text-fg-muted md:px-8">
          Gemini 生態系與開發實戰｜純前端靜態平台 · 零本機殘留 · 全面採用官方{' '}
          <code className="rounded bg-muted px-1.5 py-0.5 text-accent">google-genai</code> SDK
        </footer>
      </div>

      <ApiKeyModal open={apiKeyModalOpen} onClose={() => setApiKeyModalOpen(false)} />
      <SyncProgressModal open={syncModalOpen} onClose={() => setSyncModalOpen(false)} />
    </div>
  );
}
