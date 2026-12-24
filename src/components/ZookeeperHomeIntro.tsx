import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_ZOO_HEIGHT,
  DEFAULT_ZOO_WIDTH,
  generateZooScene,
  getSectorBounds,
  renderZooScene,
  sectorToHabitat,
  type SectorId,
  type ZooHabitatId,
} from '../game/zooEngine';
import {
  ZOO_SPRITE_CENTER_COL,
  ZOO_SPRITE_FOOT_ROW,
  drawZooAnimalSprite,
  drawZookeeperSprite,
  type ZookeeperPose,
} from '../game/zooSprites';
import {
  INTRO_KEEPER_BOB_MS,
  INTRO_KEEPER_POSE_MS,
  INTRO_SLIDE_MS,
  INTRO_VERDICT_HOLD_MS,
  ZOOKEEPER_SHOWCASE_POSES,
  ZOO_INTRO_SAMPLE_CONFIGS,
  createIntroReelState,
  stepIntroReelState,
  stepKeeperShowcasePoseIndex,
} from '../lib/zooHomeIntroRules';

export interface ZookeeperHomeIntroProps {
  onStart: () => void;
}

interface RenderedZooSample {
  id: string;
  sector: SectorId;
  habitatLabel: string;
  isZookeeper: boolean;
  verdictLabel: 'Zoo keeper spotted' | 'Empty sector';
  caption: string;
  probability: number;
  cropDataUrl: string;
}

type IntroViewportTier = 'sm' | 'md' | 'lg' | 'xl';

interface IntroTierSpec {
  tier: IntroViewportTier;
  keeperScale: 3 | 4 | 5;
  animalScale: 2 | 3;
  dioramaWidth: number;
  dioramaHeight: number;
  sectorScale: 1 | 2 | 3;
}

const INTRO_TIER_SPECS: Record<IntroViewportTier, IntroTierSpec> = {
  sm: {
    tier: 'sm',
    keeperScale: 3,
    animalScale: 2,
    dioramaWidth: 152,
    dioramaHeight: 108,
    sectorScale: 1,
  },
  md: {
    tier: 'md',
    keeperScale: 3,
    animalScale: 2,
    dioramaWidth: 152,
    dioramaHeight: 108,
    sectorScale: 1,
  },
  lg: {
    tier: 'lg',
    keeperScale: 4,
    animalScale: 3,
    dioramaWidth: 204,
    dioramaHeight: 144,
    sectorScale: 2,
  },
  xl: {
    tier: 'xl',
    keeperScale: 5,
    animalScale: 3,
    dioramaWidth: 254,
    dioramaHeight: 180,
    sectorScale: 3,
  },
};

function resolveIntroViewportTier(vw: number, vh: number): IntroViewportTier {
  if (vw <= 680) {
    return 'sm';
  }
  if (vw >= 1800 && vh >= 1140) {
    return 'xl';
  }
  if (vw >= 1120 && vh >= 850) {
    return 'lg';
  }
  return 'md';
}

function getCurrentViewportTier(): IntroViewportTier {
  if (typeof window === 'undefined') {
    return 'md';
  }
  return resolveIntroViewportTier(window.innerWidth, window.innerHeight);
}

const HABITAT_NAMES: Record<ZooHabitatId, string> = {
  savanna: 'Savanna',
  jungle: 'Jungle',
  polar: 'Polar',
  lagoon: 'Lagoon',
};

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function readThemeToken(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return val || fallback;
}

const baseSceneCache = new Map<
  number,
  { scene: ReturnType<typeof generateZooScene>; fullCanvas: HTMLCanvasElement }
>();

function getOrCreateBaseZooScene(seed: number) {
  let cached = baseSceneCache.get(seed);
  if (!cached) {
    const scene = generateZooScene({
      width: DEFAULT_ZOO_WIDTH,
      height: DEFAULT_ZOO_HEIGHT,
      difficulty: 'medium',
      seed,
      zookeeperPose: 'bucket',
    });
    // Render at native 1x logical grid (960x600) so each sector is exact 240x150
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = DEFAULT_ZOO_WIDTH;
    fullCanvas.height = DEFAULT_ZOO_HEIGHT;
    const fctx = fullCanvas.getContext('2d');
    if (fctx) {
      fctx.imageSmoothingEnabled = false;
      renderZooScene(fctx, scene, { includeGrid: false });
    }
    cached = { scene, fullCanvas };
    baseSceneCache.set(seed, cached);
  }
  return cached;
}

function buildPrepopulatedZooSamples(
  sectorScale: 1 | 2 | 3,
): RenderedZooSample[] {
  if (typeof document === 'undefined') {
    return [];
  }

  return ZOO_INTRO_SAMPLE_CONFIGS.map((cfg) => {
    const { scene, fullCanvas } = getOrCreateBaseZooScene(cfg.seed);
    const isZookeeper = cfg.kind === 'zookeeper';
    const sector: SectorId = isZookeeper
      ? scene.trueSector
      : (scene.decoySectors[0] ?? 'A2');

    const bounds = getSectorBounds(
      sector,
      DEFAULT_ZOO_WIDTH,
      DEFAULT_ZOO_HEIGHT,
    );
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = bounds.width * sectorScale;
    cropCanvas.height = bounds.height * sectorScale;
    const cctx = cropCanvas.getContext('2d');
    if (cctx) {
      cctx.imageSmoothingEnabled = false;
      cctx.drawImage(
        fullCanvas,
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height,
        0,
        0,
        cropCanvas.width,
        cropCanvas.height,
      );
    }

    const habitatLabel = HABITAT_NAMES[sectorToHabitat(sector)];
    return {
      id: cfg.id,
      sector,
      habitatLabel,
      isZookeeper,
      verdictLabel: isZookeeper ? 'Zoo keeper spotted' : 'Empty sector',
      caption: isZookeeper
        ? `Safari hat, green vest, and carrot bucket in Sector ${sector}.`
        : `Animals and visitors only in Sector ${sector}.`,
      probability: cfg.probability,
      cropDataUrl: cropCanvas.toDataURL('image/png'),
    };
  });
}

/**
 * Draws the integer-scaled Hero Zookeeper diorama (152x108 at 3x, 204x144 at 4x,
 * 254x180 at 5x) with the silver bucket + orange carrot ALWAYS held in his right-side
 * hand while his free left arm calmly cycles ('bucket' idle -> 'wave' -> 'keys'),
 * flanked by a tortoise and penguin at crisp integer scale.
 */
function paintKeeperDiorama(
  canvas: HTMLCanvasElement,
  freeArmPose: ZookeeperPose,
  isBobbing: boolean,
  tierSpec: IntroTierSpec,
): void {
  const { dioramaWidth, dioramaHeight, keeperScale, animalScale } = tierSpec;
  if (canvas.width !== dioramaWidth || canvas.height !== dioramaHeight) {
    canvas.width = dioramaWidth;
    canvas.height = dioramaHeight;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, dioramaWidth, dioramaHeight);

  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.getAttribute('data-theme') === 'dark';

  const skyFill = readThemeToken('--md-sys-color-blue-tonal', 'transparent');
  const cloudFill = readThemeToken(
    isDark ? '--md-sys-color-on-surface' : '--md-sys-color-surface',
    'transparent',
  );
  const hedgeFill = readThemeToken(
    '--md-sys-color-secondary-container',
    'transparent',
  );
  const lawnFill = readThemeToken('--md-sys-color-green-tonal', 'transparent');
  const pathEdgeFill = readThemeToken(
    '--md-sys-color-surface-container-high',
    'transparent',
  );
  const pathFill = readThemeToken(
    '--md-sys-color-surface-container',
    'transparent',
  );
  const tuftFill = readThemeToken('--md-sys-color-primary', 'transparent');

  const s = (n: number) => Math.round((n * keeperScale) / 3);

  // Band Y boundaries (multiples of 3 so 3x, 4x, 5x are exact integers)
  const hedgeTopY = s(63);
  const hedgeY = s(66);
  const lawnY = s(75);
  const pathEdgeY = s(84);
  const pathY = s(87);

  // 1. Tinted zoo sky so the tan safari hat and silver bucket pop with high contrast
  ctx.fillStyle = skyFill;
  ctx.fillRect(0, 0, dioramaWidth, lawnY);

  // Crisp pixel clouds (light) or twilight stars (dark)
  ctx.save();
  ctx.globalAlpha = isDark ? 0.35 : 0.82;
  ctx.fillStyle = cloudFill;
  const starSmall = Math.max(2, keeperScale - 1);
  if (isDark) {
    ctx.fillRect(s(18), s(12), keeperScale, keeperScale);
    ctx.fillRect(s(42), s(8), starSmall, starSmall);
    ctx.fillRect(s(118), s(11), keeperScale, keeperScale);
    ctx.fillRect(s(136), s(20), starSmall, starSmall);
  } else {
    ctx.fillRect(s(12), s(13), s(18), keeperScale);
    ctx.fillRect(s(15), s(10), s(12), keeperScale);
    ctx.fillRect(s(120), s(16), s(16), keeperScale);
    ctx.fillRect(s(123), s(13), s(10), keeperScale);
  }
  ctx.restore();

  // Stepped low botanical hedge + sunlit lawn band
  ctx.fillStyle = hedgeFill;
  ctx.fillRect(0, hedgeY, dioramaWidth, lawnY - hedgeY);
  const hedgeStepW = s(10);
  for (const bx of [8, 24, 116, 132]) {
    ctx.fillRect(s(bx), hedgeTopY, hedgeStepW, hedgeY - hedgeTopY);
  }

  ctx.fillStyle = lawnFill;
  ctx.fillRect(0, lawnY, dioramaWidth, pathEdgeY - lawnY);

  // Sandy zoo walkway ground
  ctx.fillStyle = pathEdgeFill;
  ctx.fillRect(0, pathEdgeY, dioramaWidth, pathY - pathEdgeY);
  ctx.fillStyle = pathFill;
  ctx.fillRect(0, pathY, dioramaWidth, dioramaHeight - pathY);

  // Tiny pixel grass tufts
  ctx.save();
  ctx.globalAlpha = isDark ? 0.55 : 0.45;
  ctx.fillStyle = tuftFill;
  const tuftPx = Math.max(2, Math.round((2 * keeperScale) / 3));
  const tuftY = lawnY + Math.round((4 * keeperScale) / 3);
  for (const tx of [s(12), dioramaWidth - s(12)]) {
    ctx.fillRect(tx - tuftPx, tuftY, tuftPx, tuftPx);
    ctx.fillRect(tx, tuftY - tuftPx, tuftPx, tuftPx * 2);
    ctx.fillRect(tx + tuftPx, tuftY, tuftPx, tuftPx);
  }
  ctx.restore();

  // 2. Friendly companion animals flanking the Hero Zookeeper
  const keeperCenterX =
    keeperScale === 3 ? 80 : keeperScale === 4 ? 109 : 133;
  const tortoiseX =
    keeperScale === 3 ? 24 : keeperScale === 4 ? 34 : 40;
  const penguinX =
    keeperScale === 3 ? 132 : keeperScale === 4 ? 177 : 220;

  const keeperBaseFootY = s(96);
  const keeperBobPx = isBobbing ? keeperScale : 0; // Exact 1-sprite-pixel crisp hop
  const keeperFootY = keeperBaseFootY - keeperBobPx;
  const animalFootY = s(98);
  const penguinBobPx =
    isBobbing && freeArmPose === 'wave' ? animalScale : 0;

  // Soft pixel ground contact shadows
  ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.36)' : 'rgba(60, 44, 20, 0.14)';
  const animalShadowPad = Math.max(1, Math.floor(animalScale / 2));
  ctx.fillRect(
    tortoiseX - 8 * animalScale,
    animalFootY - animalShadowPad,
    16 * animalScale,
    animalScale + 1,
  );
  ctx.fillRect(
    keeperCenterX - s(20),
    keeperBaseFootY,
    s(40),
    keeperScale + 1,
  );
  ctx.fillRect(
    penguinX - 7 * animalScale,
    animalFootY - animalShadowPad,
    13 * animalScale,
    animalScale + 1,
  );

  drawZooAnimalSprite(ctx, 'tortoise', tortoiseX, animalFootY, {
    pixelScale: animalScale,
    facing: 1,
  });

  // Composite Zookeeper: keep head, torso, legs & right-hand carrot bucket ('bucket', facing: 1)
  // 100% visible, swapping ONLY the free left arm box (cols 0..4, rows 12..19) when waving or showing keys.
  const spriteLeftX = keeperCenterX - ZOO_SPRITE_CENTER_COL * keeperScale;
  const spriteTopY = keeperFootY - ZOO_SPRITE_FOOT_ROW * keeperScale;
  const freeArmBoxX = spriteLeftX;
  const freeArmBoxY = spriteTopY + 12 * keeperScale;
  const freeArmBoxW = 5 * keeperScale;
  const freeArmBoxH = 8 * keeperScale;

  if (freeArmPose === 'bucket') {
    drawZookeeperSprite(ctx, keeperCenterX, keeperFootY, {
      pixelScale: keeperScale,
      pose: 'bucket',
      facing: 1,
    });
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, dioramaWidth, dioramaHeight);
    ctx.rect(freeArmBoxX, freeArmBoxY, freeArmBoxW, freeArmBoxH);
    ctx.clip('evenodd');
    drawZookeeperSprite(ctx, keeperCenterX, keeperFootY, {
      pixelScale: keeperScale,
      pose: 'bucket',
      facing: 1,
    });
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(freeArmBoxX, freeArmBoxY, freeArmBoxW, freeArmBoxH);
    ctx.clip();
    drawZookeeperSprite(ctx, keeperCenterX, keeperFootY, {
      pixelScale: keeperScale,
      pose: freeArmPose,
      facing: -1,
    });
    ctx.restore();
  }

  drawZooAnimalSprite(ctx, 'penguin', penguinX, animalFootY - penguinBobPx, {
    pixelScale: animalScale,
    facing: -1,
  });
}

export function ZookeeperHomeIntro({ onStart }: ZookeeperHomeIntroProps) {
  const [tier, setTier] = useState<IntroViewportTier>(getCurrentViewportTier);
  const tierSpec = INTRO_TIER_SPECS[tier];
  const samples = useMemo(
    () => buildPrepopulatedZooSamples(tierSpec.sectorScale),
    [tierSpec.sectorScale],
  );
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotionNow);
  const [reel, setReel] = useState(() =>
    createIntroReelState(0, prefersReducedMotionNow()),
  );
  const [poseIdx, setPoseIdx] = useState(0);
  const [isBobbing, setIsBobbing] = useState(false);
  const [themeTick, setThemeTick] = useState(0);

  const dioramaRef = useRef<HTMLCanvasElement | null>(null);

  const currentPoseSpec =
    ZOOKEEPER_SHOWCASE_POSES[poseIdx] ?? ZOOKEEPER_SHOWCASE_POSES[0];

  // Track viewport tier on mount & resize (bounded by both width & height)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => {
      const next = resolveIntroViewportTier(
        window.innerWidth,
        window.innerHeight,
      );
      setTier((prev) => (prev === next ? prev : next));
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Track prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      const nextReduced = mq.matches;
      setReducedMotion(nextReduced);
      if (nextReduced) {
        setIsBobbing(false);
        setReel((prev) => ({ ...prev, phase: 'verdict' }));
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Re-paint diorama canvas cleanly whenever theme changes
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
      return undefined;
    }
    const obs = new MutationObserver(() => {
      setThemeTick((t) => t + 1);
    });
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => obs.disconnect();
  }, []);

  // Paint razor-sharp integer-scaled Zookeeper + companion animals diorama synchronously after DOM commit
  useLayoutEffect(() => {
    const canvas = dioramaRef.current;
    if (!canvas) return;
    paintKeeperDiorama(
      canvas,
      currentPoseSpec.pose,
      isBobbing && !reducedMotion,
      tierSpec,
    );
  }, [currentPoseSpec.pose, isBobbing, reducedMotion, themeTick, tierSpec]);

  // Calm Zookeeper free-arm cycle ('bucket' -> 'wave' -> 'keys') with brief 1px hop
  useEffect(() => {
    if (reducedMotion) return undefined;
    let bobTimer: number | null = null;
    const intervalId = window.setInterval(() => {
      setPoseIdx((prev) => stepKeeperShowcasePoseIndex(prev));
      setIsBobbing(true);
      if (bobTimer !== null) window.clearTimeout(bobTimer);
      bobTimer = window.setTimeout(() => {
        setIsBobbing(false);
      }, INTRO_KEEPER_BOB_MS);
    }, INTRO_KEEPER_POSE_MS);

    return () => {
      window.clearInterval(intervalId);
      if (bobTimer !== null) window.clearTimeout(bobTimer);
    };
  }, [reducedMotion]);

  // Pre-populated 3-sector scan reel timer (zero network calls)
  useEffect(() => {
    if (samples.length === 0 || reducedMotion) return undefined;
    const delayMs =
      reel.phase === 'sliding' ? INTRO_SLIDE_MS : INTRO_VERDICT_HOLD_MS;
    const timerId = window.setTimeout(() => {
      setReel((prev) => stepIntroReelState(prev, samples.length));
    }, delayMs);
    return () => window.clearTimeout(timerId);
  }, [reel, reducedMotion, samples.length]);

  // Keyboard start shortcut (Enter / Space when not activating another button/link)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.key === 'Enter' || event.key === ' ') &&
        !(event.target instanceof HTMLButtonElement) &&
        !(event.target instanceof HTMLAnchorElement) &&
        !(event.target instanceof HTMLInputElement)
      ) {
        event.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  const current = samples[reel.index] ?? samples[0];
  const isRevealed = reel.phase === 'verdict';

  if (!current) {
    return null;
  }

  const frameToneClass = !isRevealed
    ? 'is-sliding'
    : current.isZookeeper
      ? 'is-green'
      : 'is-red';

  const restProbability = Math.max(0, 1 - current.probability);
  const cropWidth = 240 * tierSpec.sectorScale;
  const cropHeight = 150 * tierSpec.sectorScale;

  return (
    <>
      <h1
        className="intro-outside-title"
        data-testid="intro-outside-title"
        data-intro-tier={tierSpec.tier}
      >
        Find the zoo keeper
      </h1>

      <section
        className="card intro-home-card"
        aria-label="Find the zoo keeper"
        data-testid="home-intro-card"
        data-intro-tier={tierSpec.tier}
      >
        {/* 1. Top Row: Compact Keeper Diorama (Left) + Tagline (Right) */}
        <div className="intro-hero-row">
          <div className="intro-diorama-stage">
            <canvas
              ref={dioramaRef}
              className="intro-diorama-canvas"
              width={tierSpec.dioramaWidth}
              height={tierSpec.dioramaHeight}
              role="img"
              aria-label="Pixel art zoo keeper wearing a tan safari hat and forest-green vest while holding a silver carrot bucket beside a tortoise and penguin"
              data-testid="keeper-diorama-canvas"
              data-keeper-pose={currentPoseSpec.pose}
            />
          </div>

          <div className="intro-hero-copy">
            <p className="intro-oneliner">
              Race the Gemini Decision model to spot the hidden zoo keeper
              across 4 habitats!
            </p>
          </div>
        </div>

        {/* 2. Three-Sectors Scan Animation Well */}
        <div className="intro-demo-well" data-testid="intro-demo-stage">
          <div className="intro-demo-pair">
            <div
              key={`${current.id}-${reel.cycleKey}`}
              className={`intro-photo-frame is-pixel ${frameToneClass}`}
              data-testid="intro-photo-frame"
              data-demo-phase={reel.phase}
              data-demo-verdict={current.isZookeeper ? 'zookeeper' : 'empty'}
            >
              <img
                src={current.cropDataUrl}
                alt={`Sector ${current.sector} in ${current.habitatLabel} habitat`}
                width={cropWidth}
                height={cropHeight}
                className="intro-photo-img is-pixel"
              />

              <svg
                className="intro-scan-reticle"
                viewBox="0 0 240 150"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M16 34V16H34M206 16H224V34M224 116V134H206M34 134H16V116"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div
              className={`intro-verdict-pane ${isRevealed ? 'is-visible' : 'is-pending'}`}
              data-testid="intro-verdict-pane"
              aria-live="polite"
            >
              <div className="intro-verdict-top">
                {isRevealed ? (
                  <div
                    className={`intro-verdict-row ${
                      current.isZookeeper ? 'tone-green' : 'tone-red'
                    }`}
                    data-testid="intro-verdict-label"
                  >
                    <span className="intro-verdict-icon" aria-hidden="true">
                      <span className="material-symbols-outlined">
                        {current.isZookeeper ? 'check' : 'close'}
                      </span>
                    </span>
                    <span className="intro-verdict-word">
                      {current.verdictLabel}
                    </span>
                  </div>
                ) : (
                  <div
                    className="intro-verdict-row tone-pending"
                    data-testid="intro-verdict-label"
                  >
                    <span className="status-dot blue pulse" aria-hidden="true" />
                    <span className="intro-verdict-pending-text">
                      Scanning sector…
                    </span>
                  </div>
                )}

                <span className="intro-reel-pips" aria-hidden="true">
                  {samples.map((item, idx) => (
                    <span
                      key={item.id}
                      className={`intro-reel-pip ${idx === reel.index ? 'is-active' : ''}`}
                    />
                  ))}
                </span>
              </div>

              <p className="intro-condition-caption">
                {isRevealed
                  ? current.caption
                  : `Checking ${current.habitatLabel} Sector ${current.sector} for keeper gear…`}
              </p>

              <div className="intro-prob-stack tabular-nums">
                <div
                  className={`prob-row intro-prob-row ${
                    isRevealed && current.isZookeeper ? 'is-winner tone-green' : ''
                  }`}
                >
                  <span className="prob-option-name">
                    Sector {current.sector}
                  </span>
                  <div className="prob-bar-track">
                    <div
                      className={`prob-bar-fill ${
                        isRevealed && current.isZookeeper ? 'fill-green' : ''
                      }`}
                      style={{
                        width: isRevealed
                          ? `${Math.max(3, current.probability * 100)}%`
                          : '6%',
                      }}
                    />
                  </div>
                  <span className="prob-value">
                    {isRevealed ? current.probability.toFixed(2) : '—'}
                  </span>
                </div>

                <div
                  className={`prob-row intro-prob-row ${
                    isRevealed && !current.isZookeeper ? 'is-winner tone-red' : ''
                  }`}
                >
                  <span className="prob-option-name">Other 15 sectors</span>
                  <div className="prob-bar-track">
                    <div
                      className={`prob-bar-fill ${
                        isRevealed && !current.isZookeeper ? 'fill-red' : ''
                      }`}
                      style={{
                        width: isRevealed
                          ? `${Math.max(3, restProbability * 100)}%`
                          : '6%',
                      }}
                    />
                  </div>
                  <span className="prob-value">
                    {isRevealed ? restProbability.toFixed(2) : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Centered Primary CTA */}
        <div className="intro-cta-row">
          <button
            type="button"
            className="btn-primary intro-cta-btn"
            onClick={onStart}
            data-start="true"
            data-testid="try-it-yourself-btn"
          >
            <span>Play now</span>
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </section>
    </>
  );
}
