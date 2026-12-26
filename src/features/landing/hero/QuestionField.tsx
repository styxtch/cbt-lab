import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ThemeMode } from '../../../stores/usePreferencesStore';
import { HERO_TOTAL_QUESTIONS, type ExamQuestionStatus } from './useHeroExamStatus';

export interface CardWorldRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface QuestionFieldProps {
  theme: ThemeMode;
  statuses: ExamQuestionStatus[];
  activeQuestion: number;
  activeTileStatus: ExamQuestionStatus;
  pulseVersion: number;
  cardRect: CardWorldRect | null;
  reducedMotion: boolean;
  isVisible: boolean;
}

interface TileSeed {
  i: number;
  sx: number;
  sy: number;
  sz: number;
  ph: number;
}

const TILE_PALETTE = {
  light: {
    0: { fill: '#DFE5F2', ink: '#64748B' },
    1: { fill: '#059669', ink: '#FFFFFF' },
    2: { fill: '#FBBF24', ink: '#0F172A' },
    3: { fill: '#E11D48', ink: '#FFFFFF' },
    active: { fill: '#3B5BDB', ink: '#FFFFFF' },
  },
  dark: {
    0: { fill: '#222738', ink: '#9CA3B5' },
    1: { fill: '#10B981', ink: '#FFFFFF' },
    2: { fill: '#FBBF24', ink: '#0F172A' },
    3: { fill: '#EF4444', ink: '#FFFFFF' },
    active: { fill: '#3B5BDB', ink: '#FFFFFF' },
  },
} as const;

function createTileSeeds(): TileSeed[] {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  return Array.from({ length: HERO_TOTAL_QUESTIONS }, (_, i) => ({
    i,
    sx: (rnd() - 0.5) * 34,
    sy: (rnd() - 0.5) * 22,
    sz: -rnd() * 16,
    ph: rnd() * 6.28,
  }));
}

type ActiveBadgeType = 'none' | 'check' | 'cross' | 'question';

const STATUS_BADGE: Record<ExamQuestionStatus, ActiveBadgeType> = {
  0: 'none',
  1: 'check',
  2: 'question',
  3: 'cross',
};

const ACTIVE_CANVAS_LOGICAL = 168;
const ACTIVE_PLANE_SCALE_FACTOR = ACTIVE_CANVAS_LOGICAL / 128;

function createTileTexture(num: number, fill: string, ink: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(2, 2, 124, 124, 28);
    } else {
      ctx.rect(2, 2, 124, 124);
    }
    ctx.fill();

    ctx.fillStyle = ink;
    ctx.font = '800 48px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 64, 68);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createActiveTileTexture(
  num: number,
  fill: string,
  ink: string,
  badge: ActiveBadgeType,
  ringColor: string
): THREE.CanvasTexture {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = ACTIVE_CANVAS_LOGICAL * scale;
  canvas.height = ACTIVE_CANVAS_LOGICAL * scale;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(scale, scale);

    // Center the 124x124 rounded tile inside the 168x168 logical canvas (offset 22)
    // so the top-right badge can protrude halfway outside the tile border without clipping.
    const offset = 22;
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(offset, offset, 124, 124, 28);
    } else {
      ctx.rect(offset, offset, 124, 124);
    }
    ctx.fill();

    ctx.fillStyle = ink;
    ctx.font = '800 48px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 84, 88);

    if (badge !== 'none') {
      // Positioned directly on the top-right rounded corner arc so half protrudes outside
      const cx = 137;
      const cy = 31;
      const outerRadius = 25.5;
      const innerRadius = 21;

      // Cutout ring matching the hero canvas background
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      ctx.fillStyle = ringColor;
      ctx.fill();

      // Badge circle matching the active tile status color
      ctx.beginPath();
      ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (badge === 'check') {
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx - 8.5, cy + 0.5);
        ctx.lineTo(cx - 2.5, cy + 6.5);
        ctx.lineTo(cx + 9, cy - 6);
        ctx.stroke();
      } else if (badge === 'cross') {
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx - 7.2, cy - 7.2);
        ctx.lineTo(cx + 7.2, cy + 7.2);
        ctx.moveTo(cx + 7.2, cy - 7.2);
        ctx.lineTo(cx - 7.2, cy + 7.2);
        ctx.stroke();
      } else if (badge === 'question') {
        ctx.font = '800 27px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', cx, cy + 2);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function QuestionField({
  theme,
  statuses,
  activeQuestion,
  activeTileStatus,
  pulseVersion,
  cardRect,
  reducedMotion,
  isVisible,
}: QuestionFieldProps) {
  const { camera, invalidate } = useThree();
  const [fontsReady, setFontsReady] = useState(false);

  const textureCacheRef = useRef<Map<string, THREE.CanvasTexture>>(new Map());
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const materialRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const activeMeshRef = useRef<THREE.Mesh | null>(null);
  const activeMaterialRef = useRef<THREE.MeshBasicMaterial | null>(null);

  const statusesRef = useRef(statuses);
  statusesRef.current = statuses;
  const cardRectRef = useRef(cardRect);
  cardRectRef.current = cardRect;
  const fontsReadyRef = useRef(fontsReady);
  fontsReadyRef.current = fontsReady;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const entranceStartRef = useRef<number | null>(null);
  const pulseStartRef = useRef<number>(0);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const planeGeometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const tileSeeds = useMemo(() => createTileSeeds(), []);

  useEffect(() => {
    camera.lookAt(0, 0, 0);
  }, [camera]);

  useEffect(() => {
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const cache = textureCacheRef.current;
    return () => {
      for (const tex of cache.values()) {
        tex.dispose();
      }
      cache.clear();
      planeGeometry.dispose();
    };
  }, [planeGeometry]);

  // Track pointer for camera parallax (disabled when reduced motion is active)
  useEffect(() => {
    if (reducedMotion) {
      mouseRef.current.x = 0;
      mouseRef.current.y = 0;
      return;
    }
    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      mouseRef.current.x = e.clientX / window.innerWidth - 0.5;
      mouseRef.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [reducedMotion]);

  // Trigger 600ms pulse/spin when question number or status changes
  useEffect(() => {
    if (!reducedMotion) {
      pulseStartRef.current = performance.now();
    }
  }, [pulseVersion, reducedMotion]);

  const getTexture = (num: number, fill: string, ink: string): THREE.CanvasTexture => {
    const cache = textureCacheRef.current;
    const key = `wall|${num}|${fill}|${ink}`;
    let tex = cache.get(key);
    if (!tex) {
      tex = createTileTexture(num, fill, ink);
      cache.set(key, tex);
    }
    return tex;
  };

  const getActiveTexture = (
    num: number,
    fill: string,
    ink: string,
    badge: ActiveBadgeType,
    ringColor: string
  ): THREE.CanvasTexture => {
    const cache = textureCacheRef.current;
    const key = `active|${num}|${fill}|${ink}|${badge}|${ringColor}`;
    let tex = cache.get(key);
    if (!tex) {
      tex = createActiveTileTexture(num, fill, ink, badge, ringColor);
      cache.set(key, tex);
    }
    return tex;
  };

  const updateTransforms = useCallback(
    (cam: THREE.Camera) => {
      const r = cardRectRef.current;
      if (!r || !fontsReadyRef.current) return;

      const still = reducedMotionRef.current;
      const now = performance.now();
      if (entranceStartRef.current === null) {
        entranceStartRef.current = now;
      }

      const t = still ? 1 : Math.min(1, (now - entranceStartRef.current) / 1400);
      const k = 1 - Math.pow(1 - t, 3);
      const time = still ? 0 : now / 1000;

      const cw = (r.w * 1.55) / 11;
      const ch = Math.max((r.h * 1.3) / 10, cw * 0.8);
      const size = Math.min(cw, ch) * 0.78;
      const currentStatuses = statusesRef.current;

      for (let i = 0; i < HERO_TOTAL_QUESTIONS; i++) {
        const mesh = meshRefs.current[i];
        const mat = materialRefs.current[i];
        if (!mesh || !mat) continue;

        const tile = tileSeeds[i];
        const col = (i % 11) - 5;
        const row = 4.5 - Math.floor(i / 11);
        const gx = r.x + col * cw;
        const gy = r.y + row * ch;
        const gz = -0.09 * col * col - 0.04 * row * row - 1.5;
        const persp = (20 - gz) / 20;

        const targetX = gx * persp;
        const targetY = gy * persp;
        const floatY = still ? 0 : Math.sin(time * 0.8 + tile.ph) * 0.08;

        mesh.position.set(
          tile.sx + (targetX - tile.sx) * k,
          tile.sy + (targetY - tile.sy) * k + floatY,
          tile.sz + (gz - tile.sz) * k
        );
        mesh.scale.setScalar(size * persp);
        mesh.rotation.set(0, -col * 0.055 * k + (1 - k) * tile.ph, 0);

        const fade = THREE.MathUtils.clamp((gx - (r.x - r.w * 0.62)) / (r.w * 0.2), 0, 1);
        mat.opacity = k * fade * (currentStatuses[i] ? 0.95 : 0.75) + (1 - k) * 0.25;
      }

      const activeMesh = activeMeshRef.current;
      if (activeMesh) {
        const p = still ? 1 : Math.min(1, (now - pulseStartRef.current) / 600);
        const s = THREE.MathUtils.clamp(r.w * 0.16, 1.1, 1.7);
        const activeFloatY = still ? 0 : Math.sin(time * 1.4) * 0.07;
        activeMesh.position.set(
          r.x + r.w / 2 - s * 0.35,
          r.y + r.h / 2 + s * 0.35 + activeFloatY,
          0
        );
        activeMesh.scale.setScalar(
          s * ACTIVE_PLANE_SCALE_FACTOR * (1 + Math.sin(p * Math.PI) * 0.35)
        );
        activeMesh.rotation.set(0, (1 - p) * Math.PI * 2, 0.1);
      }

      if (still) {
        cam.position.set(0, 0, 20);
      } else {
        cam.position.x += (mouseRef.current.x * 1.2 - cam.position.x) * 0.05;
        cam.position.y += (-mouseRef.current.y * 0.8 - cam.position.y) * 0.05;
      }
      cam.lookAt(0, 0, 0);
    },
    [tileSeeds]
  );

  // Paint tile textures whenever fonts become ready, theme changes, statuses change, or activeQuestion changes
  useEffect(() => {
    if (!fontsReady) return;
    const palette = TILE_PALETTE[theme];

    for (let i = 0; i < HERO_TOTAL_QUESTIONS; i++) {
      const mat = materialRefs.current[i];
      if (!mat) continue;
      const st = statuses[i] ?? 0;
      const colors = palette[st];
      mat.map = getTexture(i + 1, colors.fill, colors.ink);
      mat.needsUpdate = true;
    }

    const activeMat = activeMaterialRef.current;
    if (activeMat) {
      const activeColors = activeTileStatus === 0 ? palette.active : palette[activeTileStatus];
      const ringColor = theme === 'dark' ? '#0B0D12' : '#F5F7FB';
      activeMat.map = getActiveTexture(
        activeQuestion,
        activeColors.fill,
        activeColors.ink,
        STATUS_BADGE[activeTileStatus],
        ringColor
      );
      activeMat.needsUpdate = true;
    }

    if (reducedMotion && isVisible) {
      updateTransforms(camera);
      invalidate();
    }
  }, [
    fontsReady,
    theme,
    statuses,
    activeQuestion,
    activeTileStatus,
    reducedMotion,
    isVisible,
    camera,
    invalidate,
    updateTransforms,
  ]);

  // Ensure immediate layout & repaint in demand mode (reduced motion) on resize or visibility restore
  useEffect(() => {
    if (!fontsReady || !cardRect || !isVisible) return;
    if (reducedMotion) {
      updateTransforms(camera);
      invalidate();
    }
  }, [fontsReady, cardRect, reducedMotion, isVisible, camera, invalidate, updateTransforms]);

  useFrame((state) => {
    updateTransforms(state.camera);
  });

  return (
    <group visible={fontsReady && cardRect !== null}>
      {tileSeeds.map((tile) => (
        <mesh
          key={tile.i}
          geometry={planeGeometry}
          ref={(el) => {
            meshRefs.current[tile.i] = el;
          }}
        >
          <meshBasicMaterial
            ref={(el) => {
              materialRefs.current[tile.i] = el;
            }}
            transparent
            depthWrite={false}
          />
        </mesh>
      ))}
      <mesh ref={activeMeshRef} geometry={planeGeometry} renderOrder={2}>
        <meshBasicMaterial ref={activeMaterialRef} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
