import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type { ThemeMode } from '../../../stores/usePreferencesStore';
import { QuestionField, type CardWorldRect } from './QuestionField';
import type { ExamQuestionStatus } from './useHeroExamStatus';

export interface HeroSceneProps {
  theme: ThemeMode;
  statuses: ExamQuestionStatus[];
  activeQuestion: number;
  activeTileStatus: ExamQuestionStatus;
  pulseVersion: number;
  cardRect: CardWorldRect | null;
  reducedMotion: boolean;
  isVisible: boolean;
}

export function HeroScene({
  theme,
  statuses,
  activeQuestion,
  activeTileStatus,
  pulseVersion,
  cardRect,
  reducedMotion,
  isVisible,
}: HeroSceneProps) {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) return null;

  const frameloop = !isVisible ? 'never' : reducedMotion ? 'demand' : 'always';

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <Canvas
        flat
        dpr={[1, 2]}
        frameloop={frameloop}
        camera={{ fov: 35, position: [0, 0, 20], near: 0.1, far: 200 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          const onLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          gl.domElement.addEventListener('webglcontextlost', onLost, { once: true });
        }}
      >
        <QuestionField
          theme={theme}
          statuses={statuses}
          activeQuestion={activeQuestion}
          activeTileStatus={activeTileStatus}
          pulseVersion={pulseVersion}
          cardRect={cardRect}
          reducedMotion={reducedMotion}
          isVisible={isVisible}
        />
      </Canvas>
    </div>
  );
}

export default HeroScene;
