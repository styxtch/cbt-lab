import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ConfirmDialogHost } from './components/feedback/ConfirmDialogHost';
import { ToastContainer } from './components/feedback/ToastContainer';
import { PwaLifecycleManager } from './components/pwa/PwaLifecycleManager';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { AppLayout } from './layouts/AppLayout';
import { ExamLayout } from './layouts/ExamLayout';

const LandingPage = lazy(() =>
  import('./features/landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const QuestionBankPage = lazy(() =>
  import('./features/question-bank/QuestionBankPage').then((m) => ({ default: m.QuestionBankPage }))
);
const PackageDetailPage = lazy(() =>
  import('./features/question-bank/PackageDetailPage').then((m) => ({ default: m.PackageDetailPage }))
);
const ImportWizardPage = lazy(() =>
  import('./features/question-bank/ImportWizardPage').then((m) => ({ default: m.ImportWizardPage }))
);
const ExamSetupPage = lazy(() =>
  import('./features/exam-setup/ExamSetupPage').then((m) => ({ default: m.ExamSetupPage }))
);
const ExamRunnerPage = lazy(() =>
  import('./features/exam-runner/ExamRunnerPage').then((m) => ({ default: m.ExamRunnerPage }))
);
const HistoryPage = lazy(() =>
  import('./features/history-review/HistoryPage').then((m) => ({ default: m.HistoryPage }))
);
const ScorecardPage = lazy(() =>
  import('./features/history-review/ScorecardPage').then((m) => ({ default: m.ScorecardPage }))
);
const ReviewPage = lazy(() =>
  import('./features/history-review/ReviewPage').then((m) => ({ default: m.ReviewPage }))
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-obs-text-secondary">
        <Loader2 className="h-4 w-4 animate-spin text-brand dark:text-brand-tint" />
        Memuat halaman...
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <PwaLifecycleManager />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/bank-soal" element={<QuestionBankPage />} />
            <Route path="/bank-soal/import" element={<ImportWizardPage />} />
            <Route path="/bank-soal/:packageId" element={<PackageDetailPage />} />
            <Route path="/exam/setup" element={<ExamSetupPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/history/:sessionId" element={<ScorecardPage />} />
            <Route path="/history/:sessionId/review" element={<ReviewPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route element={<ExamLayout />}>
            <Route path="/exam/:sessionId" element={<ExamRunnerPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <ToastContainer />
      <ConfirmDialogHost />
    </BrowserRouter>
  );
}

export default App;
