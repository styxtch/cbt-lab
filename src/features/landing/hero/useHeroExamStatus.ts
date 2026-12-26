import { useCallback, useMemo, useRef, useState } from 'react';

/**
 * 0 = kosong, 1 = benar, 2 = ragu, 3 = salah
 */
export type ExamQuestionStatus = 0 | 1 | 2 | 3;

export const HERO_TOTAL_QUESTIONS = 110;

export interface ExamStatusCounts {
  benar: number;
  salah: number;
  ragu: number;
  kosong: number;
}

function createInitialStatuses(): ExamQuestionStatus[] {
  return Array.from({ length: HERO_TOTAL_QUESTIONS }, (_, i): ExamQuestionStatus =>
    i < 14 && i !== 8 && i !== 13 ? (i % 6 === 4 ? 2 : 1) : 0
  );
}

export function useHeroExamStatus() {
  const [statuses, setStatuses] = useState<ExamQuestionStatus[]>(createInitialStatuses);
  const [activeQuestion, setActiveQuestion] = useState<number>(1);
  const [activeTileStatus, setActiveTileStatus] = useState<ExamQuestionStatus>(0);
  const activeQuestionRef = useRef<number>(1);
  const [pulseVersion, setPulseVersion] = useState<number>(0);

  const handleQuestionChange = useCallback((questionNumber: number) => {
    const clamped = Math.max(1, Math.min(HERO_TOTAL_QUESTIONS, questionNumber));
    if (activeQuestionRef.current !== clamped) {
      activeQuestionRef.current = clamped;
      setActiveQuestion(clamped);
      setActiveTileStatus(0);
      setPulseVersion((v) => v + 1);
    }
  }, []);

  const handleStatusChange = useCallback((questionNumber: number, status: ExamQuestionStatus) => {
    const idx = questionNumber - 1;
    if (idx < 0 || idx >= HERO_TOTAL_QUESTIONS) return;
    setStatuses((prev) => {
      const next = [...prev];
      next[idx] = status;
      return next;
    });
    setActiveTileStatus(status);
    setPulseVersion((v) => v + 1);
  }, []);

  const counts = useMemo<ExamStatusCounts>(() => {
    let benar = 0;
    let salah = 0;
    let ragu = 0;
    let kosong = 0;

    for (const s of statuses) {
      if (s === 1) benar += 1;
      else if (s === 3) salah += 1;
      else if (s === 2) ragu += 1;
      else kosong += 1;
    }

    return { benar, salah, ragu, kosong };
  }, [statuses]);

  return {
    statuses,
    activeQuestion,
    activeTileStatus,
    pulseVersion,
    counts,
    handleQuestionChange,
    handleStatusChange,
  };
}
