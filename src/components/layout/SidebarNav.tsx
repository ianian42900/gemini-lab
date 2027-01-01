import {
  CaretDown,
  CaretRight,
  CheckCircle,
  GithubLogo,
  House,
  Lightning,
  Notebook,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { CHAPTERS, type ChapterId, type RouteId } from '../../config/curriculum';
import { getGithubRepoUrl, SITE_CONFIG } from '../../config/site';
import { useAppStore } from '../../store/AppStoreContext';

interface SidebarNavProps {
  activeRoute: RouteId;
  activeAnchor: string | null;
  onNavigate: (hash: string) => void;
  onCloseMobile?: () => void;
  collapsed?: boolean;
}

export function SidebarNav({
  activeRoute,
  activeAnchor,
  onNavigate,
  onCloseMobile,
  collapsed = false,
}: SidebarNavProps) {
  const { state, completedCount, totalChapters, progressPercent } = useAppStore();
  const [expanded, setExpanded] = useState<Record<ChapterId, boolean>>({
    ch1: true,
    ch2: false,
    ch3: false,
    ch4: false,
    ch5: false,
    ch6: false,
  });

  const toggleExpand = (id: ChapterId) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLink = (hash: string) => {
    onNavigate(hash);
    onCloseMobile?.();
  };

  return (
    <aside
      aria-label="課程章節目錄"
      className={`flex h-full flex-col border-r border-border bg-surface transition-all duration-200 ${
        collapsed ? 'w-[72px]' : 'w-72'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        <button
          type="button"
          onClick={() => handleLink('#overview')}
          className="flex min-w-0 items-center gap-2.5 text-left"
          aria-label="回到學習總覽"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-info/40 bg-info/15 text-info">
            <Sparkle size={20} weight="duotone" aria-hidden="true" />
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate font-mono text-sm font-bold text-fg">
                {SITE_CONFIG.shortBrand}
              </div>
              <div className="truncate font-mono text-[10px] text-accent">
                {SITE_CONFIG.sdkBadge}
              </div>
            </div>
          )}
        </button>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="關閉目錄選單"
            className="rounded-lg p-1.5 text-fg-muted hover:bg-muted hover:text-fg lg:hidden"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Scrollable Navigation Tree */}
      <nav className="custom-scroll flex-1 overflow-y-auto px-3 py-4">
        {/* Overview */}
        <button
          type="button"
          onClick={() => handleLink('#overview')}
          aria-current={activeRoute === 'overview' ? 'page' : undefined}
          title={collapsed ? '學習總覽儀表板' : undefined}
          className={`mb-3 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
            activeRoute === 'overview'
              ? 'bg-info/15 text-info border border-info/35'
              : 'border border-transparent text-fg-muted hover:bg-muted hover:text-fg'
          } ${collapsed ? 'justify-center px-2' : ''}`}
        >
          <House size={18} weight={activeRoute === 'overview' ? 'duotone' : 'regular'} aria-hidden="true" />
          {!collapsed && <span>學習總覽儀表板</span>}
        </button>

        {!collapsed && (
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="font-mono text-[10px] font-semibold tracking-wider text-fg-muted uppercase">
              全章節開放跳轉
            </span>
            <span className="font-mono text-[10px] text-accent">Unlocked</span>
          </div>
        )}

        <ul className="space-y-1.5">
          {CHAPTERS.map((chapter) => {
            const isActiveChapter = activeRoute === chapter.id;
            const isCompleted = state.completedChapters[chapter.id];
            const isOpen = expanded[chapter.id] || isActiveChapter;

            return (
              <li key={chapter.id}>
                <div
                  className={`flex items-center rounded-xl border transition-colors ${
                    isActiveChapter
                      ? 'border-info/40 bg-info/10'
                      : 'border-transparent hover:bg-muted/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleLink(`#${chapter.id}`)}
                    aria-current={isActiveChapter && !activeAnchor ? 'page' : undefined}
                    title={collapsed ? `${chapter.number} ${chapter.shortTitle}` : undefined}
                    className={`flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left ${
                      collapsed ? 'justify-center px-2' : ''
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle
                        size={17}
                        weight="fill"
                        className="shrink-0 text-accent"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                          isActiveChapter
                            ? 'bg-info text-bg'
                            : 'bg-muted text-fg-muted'
                        }`}
                      >
                        {chapter.number.replace('CH ', '')}
                      </span>
                    )}

                    {!collapsed && (
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-xs font-semibold ${
                            isActiveChapter ? 'text-fg' : 'text-fg/90'
                          }`}
                        >
                          {chapter.shortTitle}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-fg-muted">
                          {chapter.supportsLiveMode && (
                            <span className="inline-flex items-center gap-0.5 text-accent">
                              <Lightning size={10} weight="fill" aria-hidden="true" />
                              Live
                            </span>
                          )}
                          {chapter.notebookFile && (
                            <span className="inline-flex items-center gap-0.5 text-thinking">
                              <Notebook size={10} aria-hidden="true" />
                              Colab
                            </span>
                          )}
                          <span>{chapter.estimatedMinutes}m</span>
                        </div>
                      </div>
                    )}
                  </button>

                  {!collapsed && (
                    <button
                      type="button"
                      onClick={() => toggleExpand(chapter.id)}
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? '收合' : '展開'} ${chapter.shortTitle} 子單元`}
                      className="mr-1 rounded-lg p-1.5 text-fg-muted hover:bg-surface hover:text-fg"
                    >
                      {isOpen ? (
                        <CaretDown size={13} aria-hidden="true" />
                      ) : (
                        <CaretRight size={13} aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                {/* Sub-units */}
                {!collapsed && isOpen && (
                  <ul className="mt-1 ml-5 space-y-0.5 border-l border-border/80 pl-3">
                    {chapter.units.map((unit) => {
                      const isUnitActive = activeAnchor === unit.anchor;
                      return (
                        <li key={unit.id}>
                          <button
                            type="button"
                            onClick={() => handleLink(`#${unit.anchor}`)}
                            className={`w-full rounded-lg px-2 py-1.5 text-left text-[11px] leading-snug transition-colors ${
                              isUnitActive
                                ? 'bg-info/15 font-medium text-info'
                                : 'text-fg-muted hover:bg-muted/60 hover:text-fg'
                            }`}
                          >
                            {unit.title}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Progress Footer */}
      <div className="shrink-0 border-t border-border p-3.5">
        {!collapsed ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-fg-muted">學習進度</span>
                <span className="font-mono font-semibold text-accent">
                  {completedCount}/{totalChapters} ({progressPercent}%)
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="課程總進度"
              >
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <a
              href={getGithubRepoUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 font-mono text-[11px] text-fg-muted transition-colors hover:border-info/50 hover:text-fg"
            >
              <GithubLogo size={14} weight="duotone" aria-hidden="true" />
              <span className="truncate">
                {SITE_CONFIG.githubUser}/{SITE_CONFIG.repoName}
              </span>
            </a>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <span className="font-mono text-[11px] font-bold text-accent">
              {completedCount}/{totalChapters}
            </span>
            <a
              href={getGithubRepoUrl()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="開啟 GitHub Repository"
              className="rounded-lg border border-border bg-muted/60 p-1.5 text-fg-muted hover:text-fg"
            >
              <GithubLogo size={15} weight="duotone" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </aside>
  );
}
