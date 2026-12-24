import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ZOOKEEPER_QUESTIONS,
  ZOOKEEPER_VISION_PROMPT,
  createDecision,
} from '../lib/decideClient';
import {
  RACE_HEAD_START_MS,
  applyDecisionResponse,
  applyHumanSectorClick,
  clearConfettiPool,
  createConfettiPool,
  createInitialRaceState,
  formatOutcomeDetail,
  formatOutcomeTitle,
  resolveZooCanvasRenderScale,
  spawnConfettiBurst,
  startRaceRound,
  stepConfettiPool,
  type ZooRaceState,
} from '../lib/zooRaceRules';
import type {
  DecisionRequest,
  DecisionResponse,
  GameStageProps,
  ReadoutQuestionMeta,
} from '../types/decisions';
import {
  ALL_SECTORS,
  DEFAULT_ZOO_HEIGHT,
  DEFAULT_ZOO_WIDTH,
  generateZooScene,
  getTopPredictedSectors,
  pointToSector,
  renderZooScene,
  renderZookeeperPortrait,
  rowColToSector,
  sectorToRowCol,
  type PredictedSectorHighlight,
  type SectorId,
  type ZooDifficulty,
  type ZooScene,
} from './zooEngine';

const DEFAULT_PORTRAIT_SIZE_PX = 60;

const QUESTION_ORDER: ReadoutQuestionMeta[] = [
  {
    key: 'zookeeper_sector',
    label: 'Which grid sector contains the zookeeper?',
    optionLabels: Object.fromEntries(ALL_SECTORS.map((s) => [s, s])),
  },
];

function getInitialSeed(): number {
  if (typeof window !== 'undefined') {
    const raw = new URLSearchParams(window.location.search).get('seed');
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed >>> 0;
      }
    }
  }
  return ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 20261103;
}

export function WhereIsZookeeperGame({
  onDecisionUpdate,
  portraitSizePx = DEFAULT_PORTRAIT_SIZE_PX,
}: GameStageProps) {
  const [difficulty, setDifficulty] = useState<ZooDifficulty>('medium');
  const [scene, setScene] = useState<ZooScene>(() =>
    generateZooScene({
      width: DEFAULT_ZOO_WIDTH,
      height: DEFAULT_ZOO_HEIGHT,
      difficulty: 'medium',
      seed: getInitialSeed(),
      zookeeperPose: 'bucket',
    }),
  );

  const [raceState, setRaceState] = useState<ZooRaceState>(() =>
    createInitialRaceState(scene.trueSector, { autostart: true }),
  );
  const [hoveredSector, setHoveredSector] = useState<SectorId | null>(null);
  const [topPredictions, setTopPredictions] = useState<PredictedSectorHighlight[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerSpanRef = useRef<HTMLSpanElement | null>(null);

  const sceneRef = useRef<ZooScene>(scene);
  sceneRef.current = scene;

  const raceStateRef = useRef<ZooRaceState>(raceState);
  raceStateRef.current = raceState;

  const hoveredSectorRef = useRef<SectorId | null>(hoveredSector);
  hoveredSectorRef.current = hoveredSector;

  const topPredictionsRef = useRef<PredictedSectorHighlight[]>(topPredictions);
  topPredictionsRef.current = topPredictions;

  const roundStartRef = useRef<number>(performance.now());
  const roundResolvedRef = useRef<boolean>(false);
  const scanInFlightRef = useRef<boolean>(false);
  const lastResponseRef = useRef<DecisionResponse | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const raceTimeoutRef = useRef<number | null>(null);
  const confettiPoolRef = useRef(createConfettiPool(36));
  const animRafRef = useRef<number | null>(null);
  const pulsePhaseRef = useRef<number>(0);

  const onDecisionUpdateRef = useRef(onDecisionUpdate);
  onDecisionUpdateRef.current = onDecisionUpdate;

  // Mirror state cleanly on document.body.dataset.state & window.__ZOO_RACE_STATE__
  useEffect(() => {
    if (typeof document !== 'undefined' && document.body) {
      document.body.dataset.state = raceState.phase;
    }
    if (typeof window !== 'undefined') {
      window.__ZOO_RACE_STATE__ = {
        actualSector: scene.trueSector,
        phase: raceState.phase,
        winner: raceState.winner,
        playerScore: raceState.playerScore,
        geminiScore: raceState.geminiScore,
      };
    }
  }, [
    raceState.geminiScore,
    raceState.phase,
    raceState.playerScore,
    raceState.winner,
    scene.trueSector,
  ]);

  // Render crisp integer-scaled pixel portrait of the Zookeeper (60x60 3x or 80x80 4x)
  useLayoutEffect(() => {
    const pCanvas = portraitCanvasRef.current;
    if (!pCanvas) return;
    pCanvas.width = portraitSizePx;
    pCanvas.height = portraitSizePx;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    renderZookeeperPortrait(ctx, portraitSizePx, 'bucket');
  }, [scene.seed, portraitSizePx]);

  // Draw main 4-habitat zoo canvas at 2x (1920x1200) or 3x (2880x1800) supersampled buffer
  const drawMainCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentScene = sceneRef.current;
    const currentRace = raceStateRef.current;
    const clientWidth =
      canvas.getBoundingClientRect().width || canvas.clientWidth || currentScene.width;
    const renderScale = resolveZooCanvasRenderScale(clientWidth);
    const targetW = currentScene.width * renderScale;
    const targetH = currentScene.height * renderScale;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    ctx.imageSmoothingEnabled = false;

    renderZooScene(ctx, currentScene, {
      includeGrid: true,
      hoveredSector: hoveredSectorRef.current,
      missedSectors: currentRace.missedSectors as SectorId[],
      topPredictions: topPredictionsRef.current,
      revealTarget: currentRace.winner !== null,
      winnerMode: currentRace.winner,
      confetti: confettiPoolRef.current,
      pulsePhase: pulsePhaseRef.current,
    });
  }, []);

  useLayoutEffect(() => {
    drawMainCanvas();
  }, [drawMainCanvas, scene, hoveredSector, raceState, topPredictions]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return undefined;
    const obs = new ResizeObserver(() => {
      const nextScale = resolveZooCanvasRenderScale(
        canvas.getBoundingClientRect().width || canvas.clientWidth,
      );
      if (canvas.width !== sceneRef.current.width * nextScale) {
        drawMainCanvas();
      }
    });
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [drawMainCanvas]);

  const stopCelebrationLoop = useCallback(() => {
    if (animRafRef.current !== null) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  const startOutcomeAnimationLoop = useCallback(
    (durationMs: number = 1400) => {
      stopCelebrationLoop();
      let prevTime = performance.now();
      const startedAt = prevTime;

      const step = (now: number) => {
        const dt = (now - prevTime) / 1000;
        prevTime = now;
        pulsePhaseRef.current = ((now - startedAt) / 900) % 1;
        const activeConfetti = stepConfettiPool(confettiPoolRef.current, dt);
        drawMainCanvas();

        if (activeConfetti > 0 || now - startedAt < durationMs) {
          animRafRef.current = window.requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
        }
      };

      animRafRef.current = window.requestAnimationFrame(step);
    },
    [drawMainCanvas, stopCelebrationLoop],
  );

  // Live 10Hz elapsed timer updated via DOM ref (zero React re-render churn)
  useEffect(() => {
    let lastText = '';

    const tick = () => {
      if (!roundResolvedRef.current && timerSpanRef.current) {
        const elapsedSec = Math.max(0, (performance.now() - roundStartRef.current) / 1000);
        const formatted = `${elapsedSec.toFixed(1)}s`;
        if (formatted !== lastText) {
          lastText = formatted;
          timerSpanRef.current.textContent = formatted;
        }
      }
    };

    const intervalId = window.setInterval(tick, 100);
    return () => window.clearInterval(intervalId);
  }, []);

  // Capture lossless 1x PNG snapshot (with A1..D4 grid, zero answer overlays) and query Vision Decision API
  const runGeminiScan = useCallback(
    async (targetScene: ZooScene) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      scanInFlightRef.current = true;

      const offscreen = document.createElement('canvas');
      offscreen.width = targetScene.width;
      offscreen.height = targetScene.height;
      const offCtx = offscreen.getContext('2d');
      if (!offCtx) {
        scanInFlightRef.current = false;
        return;
      }
      offCtx.imageSmoothingEnabled = false;
      renderZooScene(offCtx, targetScene, { includeGrid: true });

      const dataUrl = offscreen.toDataURL('image/png');
      const base64Png = dataUrl.replace(/^data:image\/png;base64,/, '');

      const request: DecisionRequest = {
        model: 'gemini-decision-1',
        input: [
          { type: 'text', text: ZOOKEEPER_VISION_PROMPT },
          {
            type: 'image',
            data: base64Png,
            mime_type: 'image/png',
            resolution: 'high',
          },
        ],
        questions: ZOOKEEPER_QUESTIONS,
      };

      onDecisionUpdateRef.current({
        request,
        response: lastResponseRef.current,
        questionOrder: QUESTION_ORDER,
        isPending: true,
        error: null,
      });

      try {
        const response = await createDecision(request, controller.signal);
        if (controller.signal.aborted) return;

        scanInFlightRef.current = false;
        lastResponseRef.current = response;

        const elapsedMs = Math.max(10, performance.now() - roundStartRef.current);
        const resolved = applyDecisionResponse(
          raceStateRef.current,
          response,
          elapsedMs,
        );
        raceStateRef.current = resolved.state;
        setRaceState(resolved.state);

        const sectorAns = response.answers.zookeeper_sector;
        if (sectorAns?.type === 'choice') {
          const ranked = getTopPredictedSectors(sectorAns.probabilities, 3);
          topPredictionsRef.current = ranked;
          setTopPredictions(ranked);
        } else {
          topPredictionsRef.current = [];
          setTopPredictions([]);
        }

        if (resolved.event === 'gemini_win') {
          roundResolvedRef.current = true;
          if (timerSpanRef.current) {
            const elapsedSec = Math.max(0.1, elapsedMs / 1000);
            timerSpanRef.current.textContent = `${elapsedSec.toFixed(1)}s`;
          }
          startOutcomeAnimationLoop(1100);
        }

        onDecisionUpdateRef.current({
          request,
          response,
          questionOrder: QUESTION_ORDER,
          isPending: false,
          error: null,
        });
      } catch (err) {
        if (controller.signal.aborted) {
          if (abortControllerRef.current === controller) {
            scanInFlightRef.current = false;
          }
          return;
        }
        scanInFlightRef.current = false;
        onDecisionUpdateRef.current({
          request,
          response: lastResponseRef.current,
          questionOrder: QUESTION_ORDER,
          isPending: false,
          error:
            err instanceof Error
              ? err.message
              : 'Gemini Decision scan failed. Please try again.',
          onRetry: () => {
            void runGeminiScan(sceneRef.current);
          },
        });
      }
    },
    [startOutcomeAnimationLoop],
  );

  // Schedule fair ~1.9s human head-start before Gemini Decision scans the zoo automatically
  const scheduleHeadStartScan = useCallback(
    (targetScene: ZooScene) => {
      if (raceTimeoutRef.current !== null) {
        window.clearTimeout(raceTimeoutRef.current);
        raceTimeoutRef.current = null;
      }

      onDecisionUpdateRef.current({
        request: {
          model: 'gemini-decision-1',
          input: [{ type: 'text', text: ZOOKEEPER_VISION_PROMPT }],
          questions: ZOOKEEPER_QUESTIONS,
        },
        response: null,
        questionOrder: QUESTION_ORDER,
        isPending: false,
        error: null,
      });

      raceTimeoutRef.current = window.setTimeout(() => {
        raceTimeoutRef.current = null;
        if (!roundResolvedRef.current) {
          void runGeminiScan(targetScene);
        }
      }, RACE_HEAD_START_MS);
    },
    [runGeminiScan],
  );

  // Round 1 mount
  const initialSceneRef = useRef(scene);
  useEffect(() => {
    roundResolvedRef.current = false;
    roundStartRef.current = performance.now();
    if (timerSpanRef.current) {
      timerSpanRef.current.textContent = '0.0s';
    }
    scheduleHeadStartScan(initialSceneRef.current);

    return () => {
      stopCelebrationLoop();
      abortControllerRef.current?.abort();
      if (raceTimeoutRef.current !== null) {
        window.clearTimeout(raceTimeoutRef.current);
        raceTimeoutRef.current = null;
      }
    };
  }, [scheduleHeadStartScan, stopCelebrationLoop]);

  const startNewRound = useCallback(
    (nextDifficulty: ZooDifficulty, prevSector: SectorId) => {
      stopCelebrationLoop();
      clearConfettiPool(confettiPoolRef.current);
      pulsePhaseRef.current = 0;
      abortControllerRef.current?.abort();
      scanInFlightRef.current = false;
      if (raceTimeoutRef.current !== null) {
        window.clearTimeout(raceTimeoutRef.current);
        raceTimeoutRef.current = null;
      }

      const nextSeed = ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1;
      const nextScene = generateZooScene({
        width: DEFAULT_ZOO_WIDTH,
        height: DEFAULT_ZOO_HEIGHT,
        difficulty: nextDifficulty,
        seed: nextSeed,
        avoidSector: prevSector,
        zookeeperPose: 'bucket',
      });

      roundResolvedRef.current = false;
      roundStartRef.current = performance.now();
      if (timerSpanRef.current) {
        timerSpanRef.current.textContent = '0.0s';
      }

      lastResponseRef.current = null;
      const nextRaceState = startRaceRound(raceStateRef.current, nextScene.trueSector);
      sceneRef.current = nextScene;
      raceStateRef.current = nextRaceState;
      hoveredSectorRef.current = null;
      topPredictionsRef.current = [];

      setScene(nextScene);
      setRaceState(nextRaceState);
      setHoveredSector(null);
      setTopPredictions([]);

      scheduleHeadStartScan(nextScene);
    },
    [scheduleHeadStartScan, stopCelebrationLoop],
  );

  const handleNewZoo = useCallback(() => {
    startNewRound(difficulty, sceneRef.current.trueSector);
  }, [difficulty, startNewRound]);

  const handleDifficultyChange = useCallback(
    (nextDiff: ZooDifficulty) => {
      if (nextDiff === difficulty) return;
      setDifficulty(nextDiff);
      startNewRound(nextDiff, sceneRef.current.trueSector);
    },
    [difficulty, startNewRound],
  );

  const submitHumanSectorGuess = useCallback(
    (guessedSector: SectorId) => {
      if (roundResolvedRef.current) return;

      const elapsedMs = Math.max(10, performance.now() - roundStartRef.current);
      const result = applyHumanSectorClick(
        raceStateRef.current,
        guessedSector,
        elapsedMs,
      );
      if (result.event === 'ignored') return;

      raceStateRef.current = result.state;
      setRaceState(result.state);

      if (result.event === 'player_win') {
        roundResolvedRef.current = true;
        if (raceTimeoutRef.current !== null) {
          window.clearTimeout(raceTimeoutRef.current);
          raceTimeoutRef.current = null;
        }
        if (timerSpanRef.current) {
          const secs = Math.max(0.1, (result.state.playerTimeMs ?? elapsedMs) / 1000);
          timerSpanRef.current.textContent = `${secs.toFixed(1)}s`;
        }

        const currentScene = sceneRef.current;
        spawnConfettiBurst(
          confettiPoolRef.current,
          currentScene.zookeeper.x,
          currentScene.zookeeper.y - 24,
        );
        startOutcomeAnimationLoop(1500);

        if (!scanInFlightRef.current && topPredictionsRef.current.length === 0) {
          void runGeminiScan(currentScene);
        }
      }
    },
    [runGeminiScan, startOutcomeAnimationLoop],
  );

  const getSectorFromPointer = useCallback(
    (clientX: number, clientY: number): SectorId | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const relX = ((clientX - rect.left) / rect.width) * scene.width;
      const relY = ((clientY - rect.top) / rect.height) * scene.height;
      return pointToSector(relX, relY, scene.width, scene.height);
    },
    [scene.height, scene.width],
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const sector = getSectorFromPointer(e.clientX, e.clientY);
      if (sector) {
        submitHumanSectorGuess(sector);
      }
    },
    [getSectorFromPointer, submitHumanSectorGuess],
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const sector = getSectorFromPointer(e.clientX, e.clientY);
      setHoveredSector((prev) => (prev === sector ? prev : sector));
    },
    [getSectorFromPointer],
  );

  const handleCanvasKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLCanvasElement>) => {
      if (raceStateRef.current.winner !== null && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        e.stopPropagation();
        handleNewZoo();
        return;
      }
      const current = hoveredSector ?? 'B2';
      const { row, col } = sectorToRowCol(current);
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row - 1, col));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row + 1, col));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row, col - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row, col + 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        submitHumanSectorGuess(current);
      }
    },
    [handleNewZoo, hoveredSector, submitHumanSectorGuess],
  );

  // Instant Enter / Space replay once a winner is decided (when not focused on another control)
  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (raceStateRef.current.winner === null) return;
      if (e.defaultPrevented || e.repeat) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (
        target?.closest(
          'button, a, input, select, textarea, [role="button"], [role="tab"], [contenteditable="true"], .api-drawer',
        )
      ) {
        return;
      }
      e.preventDefault();
      handleNewZoo();
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [handleNewZoo]);

  return (
    <div className="game-stage-root" data-game="zookeeper">
      <div className="game-toolbar">
        <div className="game-toolbar-left">
          <canvas
            ref={portraitCanvasRef}
            className="zookeeper-portrait"
            width={portraitSizePx}
            height={portraitSizePx}
            aria-label="Zoomed pixel portrait of the zookeeper"
            data-testid="zookeeper-portrait-canvas"
          />
          <div>
            <h2 className="game-toolbar-title">Zoo keeper</h2>
            <p className="meta-inline">
              Tan safari hat, forest-green vest, silver bucket with orange carrot
            </p>
          </div>
        </div>

        <div className="meta-inline tabular-nums game-toolbar-stats">
          <span>
            Time{' '}
            <span
              ref={timerSpanRef}
              className="tabular-nums game-stat-strong"
              data-testid="race-timer"
            >
              0.0s
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span data-testid="race-scoreboard">
            You <span className="game-stat-strong">{raceState.playerScore}</span> –{' '}
            <span className="game-stat-strong">{raceState.geminiScore}</span> Gemini
          </span>
        </div>
      </div>

      <div className="game-canvas-frame">
        <canvas
          ref={canvasRef}
          className={raceState.winner !== null ? 'is-resolved' : undefined}
          width={DEFAULT_ZOO_WIDTH * 2}
          height={DEFAULT_ZOO_HEIGHT * 2}
          data-testid="zookeeper-canvas"
          tabIndex={0}
          aria-label="Pixel-art four-habitat zoo divided into sectors A1 through D4"
          onClick={handleCanvasClick}
          onPointerMove={handleCanvasPointerMove}
          onPointerLeave={() => setHoveredSector(null)}
          onKeyDown={handleCanvasKeyDown}
        />

        {raceState.winner !== null && (
          <div className="zoo-outcome-overlay">
            <div
              className="zoo-outcome-card tabular-nums"
              role="status"
              aria-live="polite"
              data-testid="outcome-banner"
              data-winner={raceState.winner}
            >
              <span
                className={`zoo-outcome-icon-badge ${
                  raceState.winner === 'player' ? 'is-player' : 'is-gemini'
                }`}
                aria-hidden="true"
              >
                <span className="material-symbols-outlined">
                  {raceState.winner === 'player' ? 'emoji_events' : 'bolt'}
                </span>
              </span>

              <div className="zoo-outcome-title">
                {formatOutcomeTitle(raceState)}
              </div>

              <p className="zoo-outcome-detail">
                {formatOutcomeDetail(raceState)}
              </p>

              <button
                type="button"
                className="btn-primary zoo-outcome-cta"
                onClick={handleNewZoo}
                data-testid="new-zoo-btn"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  refresh
                </span>
                <span>Play again</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="game-controls-row">
        <div className="m3-tonal-group" role="group" aria-label="Visitor density">
          {(['easy', 'medium', 'hard'] as const).map((level) => {
            const active = difficulty === level;
            const label =
              level === 'easy'
                ? 'Easy'
                : level === 'medium'
                  ? 'Medium'
                  : 'Hard';
            return (
              <button
                key={level}
                type="button"
                className={`m3-tonal-seg${active ? ' active' : ''}`}
                aria-pressed={active}
                onClick={() => handleDifficultyChange(level)}
                data-testid={`difficulty-${level}`}
              >
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {raceState.winner === null && (
          <button
            type="button"
            className="btn-tonal"
            onClick={handleNewZoo}
            data-testid="new-zoo-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              refresh
            </span>
            <span>New zoo</span>
          </button>
        )}
      </div>
    </div>
  );
}
