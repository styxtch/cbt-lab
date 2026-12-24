import { useEffect, useState } from 'react';

/**
 * Mengelola lifecycle mount/unmount dua arah (enter & exit animation)
 * untuk bottom sheet dan modal tanpa library eksternal.
 * Memisahkan fase mount & visible agar browser pasti me-render posisi awal
 * (translateY(100%)) sebelum mentransisikannya ke translateY(0).
 */
export function useAnimatedPresence(open: boolean, exitDurationMs = 300) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }

    setVisible(false);
    const timer = window.setTimeout(() => {
      setMounted(false);
    }, exitDurationMs);
    return () => window.clearTimeout(timer);
  }, [open, exitDurationMs]);

  useEffect(() => {
    if (!mounted || !open) return;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setVisible(true);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [mounted, open]);

  return { mounted, visible };
}
