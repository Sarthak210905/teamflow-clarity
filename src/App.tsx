import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CheckCircle2, Menu, RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CommandPalette } from './components/CommandPalette';
import { NotificationBell } from './components/NotificationBell';
import { Sidebar } from './components/Sidebar';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { TeamFlowProvider, useTeamFlow } from './context/TeamFlowContext';
import { AllTasksPage } from './pages/AllTasksPage';
import { AuthPage } from './pages/AuthPage';
import { BlockersPage } from './pages/BlockersPage';
import { DailyUpdatesPage } from './pages/DailyUpdatesPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { MyTasksPage } from './pages/MyTasksPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReportsPage } from './pages/ReportsPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SettingsPage } from './pages/SettingsPage';
import { TeamsPage } from './pages/TeamsPage';

const queryClient = new QueryClient();

function AppShell() {
  const {
    currentUser,
    loading,
    error,
    toast,
    clearError,
    clearToast,
    isDemoMode,
    resetDemo,
  } = useTeamFlow();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [quickTaskId, setQuickTaskId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading TeamFlow...
      </div>
    );
  }

  if (!currentUser) {
    return <AuthPage />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:border-slate-300 hover:bg-white sm:w-72"
            >
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <span className="flex-1 text-left">Search tasks, members, pages...</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {isDemoMode && (
              <>
                <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 md:inline-block">
                  Local Demo Mode
                </span>
                <button
                  type="button"
                  onClick={resetDemo}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Reset Demo</span>
                </button>
              </>
            )}
            <NotificationBell />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:px-10 lg:py-8">
          {error && (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
              <span>{error}</span>
              <button
                type="button"
                onClick={clearError}
                className="font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          )}

          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/my-tasks" element={<MyTasksPage />} />
            <Route path="/all-tasks" element={<AllTasksPage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/daily-updates" element={<DailyUpdatesPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/blockers" element={<BlockersPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      {toast && (
        <div
          role="status"
          onClick={clearToast}
          className="fixed right-5 bottom-5 z-50 flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          <span>{toast}</span>
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectTask={(id) => setQuickTaskId(id)}
      />

      {quickTaskId && (
        <TaskDetailDrawer
          taskId={quickTaskId}
          onClose={() => setQuickTaskId(null)}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TeamFlowProvider>
          <AppShell />
        </TeamFlowProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
