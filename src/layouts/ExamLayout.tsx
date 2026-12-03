import { Outlet } from 'react-router-dom';

export function ExamLayout() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-obs-canvas dark:text-obs-text">
      <Outlet />
    </div>
  );
}
