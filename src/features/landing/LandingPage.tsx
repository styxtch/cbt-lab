import { DemoSeedModal } from '../../components/feedback/DemoSeedModal';
import { useIsMobile } from '../../hooks/useIsMobile';
import { LandingPageDesktop } from './LandingPageDesktop';
import { LandingPageMobile } from './LandingPageMobile';
import { useLandingState } from './useLandingState';

export function LandingPage() {
  const isMobile = useIsMobile();
  const state = useLandingState();

  return (
    <>
      {isMobile ? <LandingPageMobile state={state} /> : <LandingPageDesktop state={state} />}

      <DemoSeedModal
        open={state.demoModalOpen}
        onClose={state.closeDemoModal}
        fromLanding
      />
    </>
  );
}
