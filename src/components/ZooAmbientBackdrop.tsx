import { useEffect, useRef } from 'react';
import {
  drawZooAnimalSprite,
  drawZooPropSprite,
  type ZooAnimalKind,
  type ZooPropKind,
} from '../game/zooSprites';

type MotifItem =
  | { kind: 'animal'; id: ZooAnimalKind; dx: number; dy: number; facing: -1 | 1 }
  | { kind: 'prop'; id: ZooPropKind; dx: number; dy: number; facing: -1 | 1 };

const ZOO_MOTIFS: readonly (readonly MotifItem[])[] = [
  [
    { kind: 'prop', id: 'acacia_tree', dx: -18, dy: -2, facing: 1 },
    { kind: 'animal', id: 'giraffe', dx: 14, dy: 4, facing: 1 },
  ],
  [{ kind: 'animal', id: 'elephant', dx: 0, dy: 0, facing: 1 }],
  [
    { kind: 'prop', id: 'bamboo_clump', dx: -16, dy: -2, facing: 1 },
    { kind: 'animal', id: 'panda', dx: 12, dy: 4, facing: -1 },
  ],
  [{ kind: 'animal', id: 'lion', dx: 0, dy: 0, facing: -1 }],
  [
    { kind: 'animal', id: 'penguin', dx: -12, dy: 0, facing: 1 },
    { kind: 'animal', id: 'penguin', dx: 12, dy: 3, facing: -1 },
  ],
  [{ kind: 'animal', id: 'tortoise', dx: 0, dy: 0, facing: 1 }],
  [
    { kind: 'animal', id: 'flamingo', dx: -12, dy: 0, facing: 1 },
    { kind: 'animal', id: 'flamingo', dx: 12, dy: 3, facing: -1 },
  ],
  [{ kind: 'animal', id: 'zebra', dx: 0, dy: 0, facing: -1 }],
  [
    { kind: 'prop', id: 'palm_tree', dx: -16, dy: -2, facing: -1 },
    { kind: 'animal', id: 'macaw', dx: 12, dy: 2, facing: 1 },
  ],
  [{ kind: 'animal', id: 'tiger', dx: 0, dy: 0, facing: -1 }],
  [{ kind: 'animal', id: 'hippo', dx: 0, dy: 0, facing: 1 }],
  [{ kind: 'animal', id: 'monkey', dx: 0, dy: 0, facing: 1 }],
  [{ kind: 'animal', id: 'polar_bear', dx: 0, dy: 0, facing: -1 }],
  [{ kind: 'animal', id: 'seal', dx: 0, dy: 0, facing: 1 }],
];

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function boxesOverlap(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function expandBox(rect: DOMRect, pad: number): Box {
  return {
    left: rect.left - pad,
    top: rect.top - pad,
    right: rect.right + pad,
    bottom: rect.bottom + pad,
  };
}

function hash2d(col: number, row: number): number {
  let h = Math.imul(col * 374761393 + row * 668265263 + 0x9e3779b9, 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function drawPixelTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  px: number,
  isDark: boolean,
): void {
  ctx.fillStyle = isDark ? '#4A3E2B' : '#C2AC80';
  ctx.fillRect(Math.round(x - 2 * px), Math.round(y), px, px);
  ctx.fillRect(Math.round(x), Math.round(y - px), px, 2 * px);
  ctx.fillRect(Math.round(x + 2 * px), Math.round(y), px, px);
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  halfW: number,
  px: number,
  isDark: boolean,
): void {
  ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(104, 78, 36, 0.14)';
  const w = Math.round(halfW * 2);
  ctx.fillRect(Math.round(x - halfW), Math.round(y - px), w, px * 2);
}

export function ZooAmbientBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId: number | null = null;

    const paint = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw <= 0 || vh <= 0) return;

      const dpr = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
      const bufW = vw * dpr;
      const bufH = vh * dpr;
      if (canvas.width !== bufW || canvas.height !== bufH) {
        canvas.width = bufW;
        canvas.height = bufH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, vw, vh);

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

      const offscreen = document.createElement('canvas');
      offscreen.width = bufW;
      offscreen.height = bufH;
      const octx = offscreen.getContext('2d');
      if (!octx) return;
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.imageSmoothingEnabled = false;

      const keepOutBoxes: Box[] = [];
      const outsideTitleEl = document.querySelector('[data-testid="intro-outside-title"]');
      const introEl = document.querySelector('[data-testid="home-intro-card"]');
      const stageEl = document.querySelector('[data-testid="game-stage-card"]');
      const readoutEl = document.querySelector('[data-testid="decision-readout-card"]');
      const brandEl = document.querySelector('.brand-title');
      const headerRightEl = document.querySelector('.top-bar-right');

      const outsideTitleRect = outsideTitleEl?.getBoundingClientRect();
      const introRect = introEl?.getBoundingClientRect();
      const stageRect = stageEl?.getBoundingClientRect();
      const readoutRect = readoutEl?.getBoundingClientRect();
      const brandRect = brandEl?.getBoundingClientRect();
      const headerRightRect = headerRightEl?.getBoundingClientRect();

      if (outsideTitleRect && outsideTitleRect.width > 0) {
        keepOutBoxes.push(expandBox(outsideTitleRect, 22));
      }
      if (introRect && introRect.width > 0) keepOutBoxes.push(expandBox(introRect, 14));
      if (stageRect && stageRect.width > 0) keepOutBoxes.push(expandBox(stageRect, 14));
      if (readoutRect && readoutRect.width > 0) keepOutBoxes.push(expandBox(readoutRect, 14));
      if (brandRect && brandRect.width > 0) keepOutBoxes.push(expandBox(brandRect, 28));
      if (headerRightRect && headerRightRect.width > 0) keepOutBoxes.push(expandBox(headerRightRect, 28));

      const isHome = Boolean(outsideTitleEl);
      const pixelScale = 2;
      const drawQueue: Array<{
        kind: 'animal' | 'prop';
        id: ZooAnimalKind | ZooPropKind;
        x: number;
        y: number;
        facing: -1 | 1;
      }> = [];

      // 1. In playing mode, subtle low-height 2x creatures strolling in the open top-bar clearing
      const topCardTop = outsideTitleRect?.top ?? introRect?.top ?? stageRect?.top;
      if (!isHome && vw >= 960 && headerRightRect && topCardTop !== undefined) {
        const safeL = brandRect && brandRect.width > 0 ? brandRect.right + 80 : 120;
        const safeR = headerRightRect.left - 80;
        const headerBottomY = Math.min(54, Math.round(topCardTop - 16));
        if (safeR - safeL >= 420 && headerBottomY >= 46) {
          const topSpots: Array<{ id: ZooAnimalKind; frac: number; facing: -1 | 1 }> = [
            { id: 'tortoise', frac: 0.22, facing: 1 },
            { id: 'penguin', frac: 0.52, facing: 1 },
            { id: 'panda', frac: 0.8, facing: -1 },
          ];
          for (const spot of topSpots) {
            const sx = Math.round(safeL + (safeR - safeL) * spot.frac);
            const spotBox: Box = {
              left: sx - 28,
              top: headerBottomY - 36,
              right: sx + 28,
              bottom: headerBottomY + 6,
            };
            if (!keepOutBoxes.some((kb) => boxesOverlap(spotBox, kb))) {
              drawQueue.push({
                kind: 'animal',
                id: spot.id,
                x: sx,
                y: headerBottomY,
                facing: spot.facing,
              });
            }
          }
        }
      }

      // 2. Staggered organic pixel-zoo motifs across all open tan space (never clipped by cards)
      const cellW = 164;
      const cellH = 128;
      const gridStartY = isHome ? 78 : 118;
      const minMotifTop = isHome ? 18 : 70;
      const cols = Math.max(2, Math.ceil(vw / cellW) + 1);
      const rows = Math.max(2, Math.ceil((vh - minMotifTop) / cellH) + 1);

      let placedCount = 0;
      for (let r = 0; r < rows; r++) {
        const rowStagger = (r % 2) * (cellW * 0.5);
        for (let c = 0; c < cols; c++) {
          const jx = (hash2d(c + 11, r + 3) - 0.5) * 38;
          const jy = (hash2d(c + 29, r + 17) - 0.5) * 26;
          const cx = Math.round(c * cellW + rowStagger + jx);
          const cy = Math.round(gridStartY + r * cellH + jy);

          const motifBounds: Box = {
            left: cx - 38,
            top: cy - 66,
            right: cx + 38,
            bottom: cy + 10,
          };

          if (
            motifBounds.left < 16 ||
            motifBounds.right > vw - 16 ||
            motifBounds.top < minMotifTop ||
            motifBounds.bottom > vh - 10
          ) {
            continue;
          }

          if (keepOutBoxes.some((kb) => boxesOverlap(motifBounds, kb))) {
            continue;
          }

          // Advance deterministically with coprime stride so neighbors never repeat species
          const motif = ZOO_MOTIFS[(placedCount * 5 + r * 3 + c) % ZOO_MOTIFS.length]!;
          placedCount += 1;
          const flipGroup: -1 | 1 = hash2d(c + 71, r + 53) > 0.5 ? -1 : 1;

          drawPixelTuft(octx, cx + flipGroup * 22, cy + 4, pixelScale, isDark);

          for (const item of motif) {
            drawQueue.push({
              kind: item.kind,
              id: item.id,
              x: Math.round(cx + item.dx * flipGroup),
              y: Math.round(cy + item.dy),
              facing: (item.facing * flipGroup) as -1 | 1,
            });
          }
        }
      }

      drawQueue.sort((a, b) => a.y - b.y);

      for (const s of drawQueue) {
        drawGroundShadow(octx, s.x, s.y, 13, pixelScale, isDark);
        if (s.kind === 'prop') {
          drawZooPropSprite(octx, s.id as ZooPropKind, s.x, s.y, {
            pixelScale,
            facing: s.facing,
          });
        } else {
          drawZooAnimalSprite(octx, s.id as ZooAnimalKind, s.x, s.y, {
            pixelScale,
            facing: s.facing,
          });
        }
      }

      ctx.save();
      ctx.globalAlpha = isDark ? 0.24 : 0.38;
      ctx.drawImage(offscreen, 0, 0, vw, vh);
      ctx.restore();
    };

    const schedulePaint = () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        paint();
      });
    };

    schedulePaint();

    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => schedulePaint())
        : null;
    const syncObservedElements = () => {
      if (!resizeObs) return;
      resizeObs.disconnect();
      resizeObs.observe(document.body);
      const targets = [
        document.querySelector('[data-testid="intro-outside-title"]'),
        document.querySelector('[data-testid="home-intro-card"]'),
        document.querySelector('[data-testid="game-stage-card"]'),
        document.querySelector('[data-testid="decision-readout-card"]'),
        document.querySelector('.top-bar-inner'),
        document.querySelector('.brand-title'),
        document.querySelector('.top-bar-right'),
      ];
      for (const el of targets) {
        if (el) resizeObs.observe(el);
      }
    };
    syncObservedElements();

    const themeObs = new MutationObserver(() => schedulePaint());
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    if (document.body) {
      themeObs.observe(document.body, {
        attributes: true,
        attributeFilter: ['data-state'],
      });
    }

    const mainEl = document.querySelector('.studio-main');
    const viewObs = new MutationObserver(() => {
      syncObservedElements();
      schedulePaint();
    });
    if (mainEl) {
      viewObs.observe(mainEl, { childList: true });
    }

    window.addEventListener('resize', schedulePaint);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObs?.disconnect();
      themeObs.disconnect();
      viewObs.disconnect();
      window.removeEventListener('resize', schedulePaint);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="zoo-ambient-backdrop"
      aria-hidden="true"
      data-testid="zoo-ambient-backdrop"
    />
  );
}
