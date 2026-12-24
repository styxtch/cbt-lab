import { db } from '../db/database';
import type { ExamSession } from '../db/types';
import { confirmDialog } from '../stores/useConfirmStore';
import { formatCountdown } from './formatTime';

export interface ResumeExamRouteState {
  showCountdown: true;
  countdownMode: 'START' | 'RESUME';
  autoResumeAfterCountdown?: boolean;
}

/**
 * Menampilkan modal konfirmasi sebelum melanjutkan sesi ujian aktif.
 * Mengembalikan `true` jika pengguna mengonfirmasi untuk masuk ke ruang ujian.
 */
export async function confirmResumeSession(
  session: ExamSession,
  knownAnsweredCount?: number
): Promise<boolean> {
  let answeredCount = knownAnsweredCount;
  if (answeredCount === undefined) {
    const answers = await db.sessionAnswers.where('sessionId').equals(session.id).toArray();
    answeredCount = answers.filter((a) => a.selectedOptionLabel !== null).length;
  }

  const isPaused = Boolean(session.allowPause && session.isPaused);
  const elapsedSec = isPaused
    ? 0
    : Math.max(0, Math.floor((Date.now() - session.lastTickAt) / 1000));
  const effectiveRemaining = Math.max(0, session.remainingSeconds - elapsedSec);

  return confirmDialog({
    title: 'Lanjutkan Ujian Sekarang?',
    description: isPaused
      ? `Sesi "${session.title}" saat ini sedang dijeda. Setelah konfirmasi, hitungan mundur 3 detik akan dimulai sebelum soal ditampilkan dan timer kembali berjalan.`
      : `Kamu akan kembali masuk ke ruang ujian "${session.title}". Hitungan mundur 3 detik akan ditampilkan sebelum soal dibuka.`,
    variant: 'info',
    confirmText: 'Lanjutkan Ujian',
    cancelText: 'Nanti Saja',
    summaryItems: [
      {
        label: 'Terjawab',
        value: `${answeredCount}/${session.totalQuestions}`,
        tone: 'success',
      },
      {
        label: 'Sisa Waktu',
        value: formatCountdown(effectiveRemaining),
        tone: effectiveRemaining <= 300 ? 'warning' : 'neutral',
      },
      {
        label: 'Status',
        value: isPaused ? 'Dijeda' : 'Berjalan',
        tone: isPaused ? 'warning' : 'neutral',
      },
    ],
  });
}
