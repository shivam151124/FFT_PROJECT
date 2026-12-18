import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import LandingView from './views/LandingView';
import StudentView from './views/StudentView';

const LecturesView = lazy(() => import('./views/LecturesView'));
const ConsoleView = lazy(() => import('./views/ConsoleView'));
const ProjectorView = lazy(() => import('./views/ProjectorView'));
const ReportView = lazy(() => import('./views/ReportView'));

function PageSpinner() {
  return (
    <main role="status" className="min-h-screen bg-forest-50 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-forest-200 border-t-forest-900 rounded-full motion-safe:animate-spin" />
      <span className="sr-only">Loading</span>
    </main>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="min-h-screen bg-forest-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl p-8 border border-forest-100 shadow-lg max-w-md w-full text-center">
            <h1 className="text-xl font-bold text-forest-900 mb-2">Something went wrong</h1>
            <p className="text-sm text-forest-600 mb-4">
              Reload the page to try again. If it keeps happening, go back to the home page.
            </p>
            <pre className="text-xs text-left bg-forest-50 p-3 rounded-lg overflow-auto max-h-40 text-forest-800 mb-6 whitespace-pre-wrap">
              {this.state.error.message || 'Unknown error'}
            </pre>
            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-5 bg-forest-900 hover:bg-forest-700 text-white font-bold text-sm rounded-xl transition-colors"
              >
                Reload page
              </button>
              <a
                href="/"
                className="min-h-[44px] px-5 inline-flex items-center bg-white hover:bg-forest-50 text-forest-900 font-bold text-sm rounded-xl border border-forest-200 transition-colors"
              >
                Home
              </a>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

function RequireTeacher({ children }) {
  const { user, role, authInitialized } = useAuthStore();

  if (!authInitialized) {
    return <PageSpinner />;
  }

  if (!user || role !== 'teacher') {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  useEffect(() => {
    const unsub = useAuthStore.getState().initAuth();
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<PageSpinner />}>
          <Routes>
            <Route path="/" element={<LandingView />} />
            <Route path="/join/:code" element={<StudentView />} />
            <Route path="/lectures" element={<RequireTeacher><LecturesView /></RequireTeacher>} />
            <Route path="/present/:sessionId" element={<RequireTeacher><ConsoleView /></RequireTeacher>} />
            <Route path="/present/:sessionId/screen" element={<RequireTeacher><ProjectorView /></RequireTeacher>} />
            <Route path="/report/:sessionId" element={<RequireTeacher><ReportView /></RequireTeacher>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
