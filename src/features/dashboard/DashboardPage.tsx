import { DemoSeedModal } from '../../components/feedback/DemoSeedModal';
import { useIsMobile } from '../../hooks/useIsMobile';
import { DashboardPageDesktop } from './DashboardPageDesktop';
import { DashboardPageMobile } from './DashboardPageMobile';
import { useDashboardState } from './useDashboardState';

export function DashboardPage() {
  const isMobile = useIsMobile();
  const state = useDashboardState();

  return (
    <>
      {isMobile ? <DashboardPageMobile state={state} /> : <DashboardPageDesktop state={state} />}

      <DemoSeedModal open={state.demoModalOpen} onClose={state.closeDemoModal} />
    </>
  );
}
