import { Outlet } from 'react-router-dom';

export function ExamLayout() {
  return (
    <div className="min-h-screen text-slate-900 dark:text-obs-text">
      <Outlet />
    </div>
  );
}
