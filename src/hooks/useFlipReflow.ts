import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

interface LayoutSnapshot {
  cardHeight: number;
  tops: Map<string, number>;
}

const FLIP_DURATION_MS = 210;
const STAGGER_STEP_MS = 28;
const FLIP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const MAX_DELTA_PX = 280;

/**
 * Smooth staggered FLIP (First-Last-Invert-Play) layout reflow hook.
 * Animates option tiles (A–E), action bar, and card height one by one in a clean
 * cascade when switching between questions of different lengths—without opacity fade/flicker.
 */
export function useFlipReflow(triggerKey: string) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemElementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevSnapshotRef = useRef<LayoutSnapshot | null>(null);
  const activeAnimationsRef = useRef<Animation[]>([]);
  const isAnimatingRef = useRef(false);
  const prevTriggerRef = useRef<string>(triggerKey);

  const registerItem = useCallback((id: string) => {
    return (node: HTMLElement | null) => {
      if (node) {
        itemElementsRef.current.set(id, node);
      } else {
        itemElementsRef.current.delete(id);
      }
    };
  }, []);

  const measureSnapshot = useCallback((): LayoutSnapshot | null => {
    const container = containerRef.current;
    if (!container) return null;

    const containerRect = container.getBoundingClientRect();
    const tops = new Map<string, number>();

    itemElementsRef.current.forEach((el, id) => {
      if (!el.isConnected) return;
      const rect = el.getBoundingClientRect();
      tops.set(id, rect.top - containerRect.top);
    });

    return {
      cardHeight: containerRect.height,
      tops,
    };
  }, []);

  const cancelRunningAnimations = useCallback(() => {
    for (const anim of activeAnimationsRef.current) {
      try {
        anim.cancel();
      } catch {
        // Ignore already finished animations
      }
    }
    activeAnimationsRef.current = [];
    isAnimatingRef.current = false;
    if (containerRef.current) {
      containerRef.current.style.overflow = '';
    }
  }, []);

  // Keep snapshot fresh when content resizes while staying on the same question
  // (e.g., font size change, image load, window resize)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      if (isAnimatingRef.current) return;
      const snap = measureSnapshot();
      if (snap) {
        prevSnapshotRef.current = snap;
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [measureSnapshot]);

  // Run staggered FLIP before browser paint when triggerKey (active question) changes
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSameTrigger = prevTriggerRef.current === triggerKey;
    prevTriggerRef.current = triggerKey;

    if (isSameTrigger || !prevSnapshotRef.current) {
      prevSnapshotRef.current = measureSnapshot();
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Cancel any active animation first so we measure clean target geometry
    cancelRunningAnimations();

    const prev = prevSnapshotRef.current;
    const next = measureSnapshot();
    if (!next) return;

    prevSnapshotRef.current = next;

    if (prefersReducedMotion || typeof container.animate !== 'function') {
      return;
    }

    // Collect connected items sorted visually top-to-bottom
    const orderedItems: Array<{
      id: string;
      el: HTMLElement;
      nextTop: number;
      delta: number;
    }> = [];

    let lastDelta = 0;
    const connectedEntries = Array.from(itemElementsRef.current.entries())
      .filter(([, el]) => el.isConnected && typeof el.animate === 'function')
      .map(([id, el]) => ({ id, el, nextTop: next.tops.get(id) }))
      .filter((entry): entry is { id: string; el: HTMLElement; nextTop: number } => entry.nextTop !== undefined)
      .sort((a, b) => a.nextTop - b.nextTop);

    for (const entry of connectedEntries) {
      const prevTop = prev.tops.get(entry.id);
      const rawDelta = prevTop !== undefined ? prevTop - entry.nextTop : lastDelta;
      const clampedDelta = Math.max(-MAX_DELTA_PX, Math.min(MAX_DELTA_PX, rawDelta));
      lastDelta = clampedDelta;
      if (Math.abs(clampedDelta) > 1) {
        orderedItems.push({ ...entry, delta: clampedDelta });
      }
    }

    // Determine dominant movement direction:
    // - Moving UP (long -> short, delta > 0): cascade top-to-bottom (A -> B -> C -> D -> E -> bar)
    // - Moving DOWN (short -> long, delta < 0): cascade bottom-to-top (bar -> E -> D -> C -> B -> A)
    // This prevents items from colliding/overlapping while unfolding!
    const avgDelta =
      orderedItems.length > 0
        ? orderedItems.reduce((sum, item) => sum + item.delta, 0) / orderedItems.length
        : 0;
    const isMovingDown = avgDelta < 0;
    const totalMoving = orderedItems.length;

    const animations: Animation[] = [];
    let maxDelay = 0;

    // 1. Staggered glide for each option tile & action bar
    orderedItems.forEach((item, visualIdx) => {
      const stepIdx = isMovingDown ? totalMoving - 1 - visualIdx : visualIdx;
      const delay = stepIdx * STAGGER_STEP_MS;
      if (delay > maxDelay) maxDelay = delay;

      const anim = item.el.animate(
        [{ transform: `translateY(${item.delta}px)` }, { transform: 'translateY(0px)' }],
        {
          duration: FLIP_DURATION_MS,
          delay,
          easing: FLIP_EASING,
          fill: 'backwards',
        }
      );
      animations.push(anim);
    });

    // 2. Smoothly glide card container height across the full cascade window
    const heightDelta = prev.cardHeight - next.cardHeight;
    if (Math.abs(heightDelta) > 2) {
      container.style.overflow = 'hidden';
      const cardAnim = container.animate(
        [{ height: `${prev.cardHeight}px` }, { height: `${next.cardHeight}px` }],
        {
          duration: FLIP_DURATION_MS + maxDelay,
          easing: FLIP_EASING,
        }
      );
      animations.push(cardAnim);
    }

    if (animations.length > 0) {
      isAnimatingRef.current = true;
      activeAnimationsRef.current = animations;

      void Promise.allSettled(animations.map((a) => a.finished)).then(() => {
        if (activeAnimationsRef.current === animations) {
          activeAnimationsRef.current = [];
          isAnimatingRef.current = false;
          if (containerRef.current) {
            containerRef.current.style.overflow = '';
          }
          const settled = measureSnapshot();
          if (settled) {
            prevSnapshotRef.current = settled;
          }
        }
      });
    }
  }, [triggerKey, measureSnapshot, cancelRunningAnimations]);

  useEffect(() => cancelRunningAnimations, [cancelRunningAnimations]);

  return { containerRef, registerItem };
}
