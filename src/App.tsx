import { useEffect } from 'react';
import { Ch1Ecosystem } from './chapters/ch1/Ch1Ecosystem';
import { Ch2ThinkingSampling } from './chapters/ch2/Ch2ThinkingSampling';
import { Ch3StructuredMultimodal } from './chapters/ch3/Ch3StructuredMultimodal';
import { Ch4ToolsGrounding } from './chapters/ch4/Ch4ToolsGrounding';
import { Ch5CachingTokens } from './chapters/ch5/Ch5CachingTokens';
import { Ch6AgentMcpSkills } from './chapters/ch6/Ch6AgentMcpSkills';
import { OverviewPage } from './chapters/OverviewPage';
import { AppShell } from './components/layout/AppShell';
import { useHashRoute } from './hooks/useHashRoute';
import { useReducedMotion } from './hooks/useReducedMotion';
import { AppStoreProvider, useAppStore } from './store/AppStoreContext';

function AppContent() {
  const { rawHash, routeId, anchorId, navigate } = useHashRoute();
  const { setLastVisitedRoute } = useAppStore();
  const reducedMotion = useReducedMotion();

  // Save last visited route for Overview "continue learning" CTA
  useEffect(() => {
    setLastVisitedRoute(rawHash);
  }, [rawHash, setLastVisitedRoute]);

  // Handle sub-anchor scrolling or scroll to top when switching chapters
  useEffect(() => {
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
    if (anchorId) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) {
          el.scrollIntoView({ behavior, block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior });
  }, [routeId, anchorId, reducedMotion]);

  const renderPage = () => {
    switch (routeId) {
      case 'ch1':
        return <Ch1Ecosystem onNavigate={navigate} />;
      case 'ch2':
        return <Ch2ThinkingSampling onNavigate={navigate} />;
      case 'ch3':
        return <Ch3StructuredMultimodal onNavigate={navigate} />;
      case 'ch4':
        return <Ch4ToolsGrounding onNavigate={navigate} />;
      case 'ch5':
        return <Ch5CachingTokens onNavigate={navigate} />;
      case 'ch6':
        return <Ch6AgentMcpSkills onNavigate={navigate} />;
      case 'overview':
      default:
        return <OverviewPage onNavigate={navigate} />;
    }
  };

  return (
    <AppShell activeRoute={routeId} activeAnchor={anchorId} onNavigate={navigate}>
      {renderPage()}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <AppContent />
    </AppStoreProvider>
  );
}
