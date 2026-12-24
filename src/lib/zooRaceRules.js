export const RAW_HEAD_START_MS = 0;
export const FAIR_FIGHT_HEAD_START_MS = 1500;
export const RACE_HEAD_START_MS = 1900;

export function resolvePlayViewportTier(vw, vh) {
  const safeVw = Math.max(320, Number(vw) || 1440);
  const safeVh = Math.max(360, Number(vh) || 900);
  if (safeVw <= 860) {
    return 'sm';
  }
  if (safeVw >= 1800 && safeVh >= 1080) {
    return 'xl';
  }
  if (safeVw >= 1400 && safeVh >= 880) {
    return 'lg';
  }
  return 'md';
}

export function resolvePlayViewportLayout(vw, vh) {
  const safeVw = Math.max(320, Number(vw) || 1440);
  const safeVh = Math.max(360, Number(vh) || 900);
  const tier = resolvePlayViewportTier(safeVw, safeVh);

  if (tier === 'sm') {
    return {
      tier,
      maxWidthPx: Math.round(safeVw),
      portraitSizePx: 60,
    };
  }

  if (tier === 'xl') {
    const hAvail = Math.max(380, safeVh - 350);
    const maxCanvasW = hAvail * 1.6;
    const maxStageW = maxCanvasW + 48;
    const stageFrac = 2.1 / 3.1;
    const gridChromeW = 48 + 24;
    const heightBoundedMaxW = Math.floor(maxStageW / stageFrac + gridChromeW);
    const widthBoundedMaxW = Math.round(Math.min(safeVw * 0.927, 2240));
    const maxWidthPx = Math.max(1200, Math.min(widthBoundedMaxW, heightBoundedMaxW));
    return {
      tier,
      maxWidthPx,
      portraitSizePx: 80,
    };
  }

  if (tier === 'lg') {
    const hAvail = Math.max(380, safeVh - 315);
    const maxCanvasW = hAvail * 1.6;
    const maxStageW = maxCanvasW + 44;
    const stageFrac = 1.82 / 2.82;
    const gridChromeW = 48 + 22;
    const heightBoundedMaxW = Math.floor(maxStageW / stageFrac + gridChromeW);
    const widthBoundedMaxW = Math.round(Math.min(safeVw * 0.9667, 1740));
    const maxWidthPx = Math.max(960, Math.min(widthBoundedMaxW, heightBoundedMaxW));
    return {
      tier,
      maxWidthPx,
      portraitSizePx: 60,
    };
  }

  const hAvail = Math.max(380, safeVh - 286);
  const maxCanvasW = hAvail * 1.6;
  const maxStageW = maxCanvasW + 40;
  const isCompactSplit = safeVw <= 1080;
  const stageFrac = isCompactSplit ? 1.35 / 2.35 : 1.65 / 2.65;
  const gridChromeW = 48 + (isCompactSplit ? 16 : 20);
  const heightBoundedMaxW = Math.floor(maxStageW / stageFrac + gridChromeW);
  const widthBoundedMaxW = Math.round(Math.min(safeVw * 0.96, 1340));
  const maxWidthPx = Math.max(640, Math.min(widthBoundedMaxW, heightBoundedMaxW));
  return {
    tier,
    maxWidthPx,
    portraitSizePx: 60,
  };
}

export function resolveZooCanvasRenderScale(clientWidth) {
  return Number(clientWidth) > 960 ? 3 : 2;
}

const CONFETTI_COLORS = [
  '#1B6B3A',
  '#8A5100',
  '#EA580C',
  '#FACC15',
  '#16A34A',
  '#FFFFFF',
];

export function getHeadStartDelayMs(mode) {
  return mode === 'fair' ? FAIR_FIGHT_HEAD_START_MS : RAW_HEAD_START_MS;
}

export function formatStopwatchSeconds(elapsedMs) {
  const centiseconds = Math.round(Math.max(0, Number(elapsedMs) || 0) / 10);
  return `${(centiseconds / 100).toFixed(2)}s`;
}

export function getOutcomeBannerDock(sector) {
  const rowChar = typeof sector === 'string' && sector.length > 0 ? sector[0].toUpperCase() : 'A';
  return rowChar === 'A' || rowChar === 'B' ? 'bottom' : 'top';
}

export function formatOutcomeBannerText(state) {
  if (!state || !state.winner) {
    return '';
  }
  if (state.winner === 'player') {
    const secs = Math.max(0.1, (Number(state.playerTimeMs) || 100) / 1000).toFixed(1);
    return `You won · Sector ${state.actualSector} in ${secs}s`;
  }
  const sector = state.geminiPredictedSector || state.actualSector;
  const ms = Math.max(1, Math.round(Number(state.geminiLatencyMs) || 0));
  return `Gemini won · Sector ${sector} in ${ms}ms`;
}

export function formatOutcomeTitle(state) {
  if (!state || !state.winner) {
    return '';
  }
  return state.winner === 'player' ? 'You won!' : 'Gemini won!';
}

export function formatOutcomeDetail(state) {
  if (!state || !state.winner) {
    return '';
  }
  if (state.winner === 'player') {
    const secs = (Math.max(0, Number(state.playerTimeMs) || 0) / 1000).toFixed(2);
    return `Found in Sector ${state.actualSector} · ${secs}s`;
  }
  const ms = state.geminiLatencyMs ?? state.geminiElapsedMs ?? 0;
  return `Found in Sector ${state.actualSector} · ${ms} ms`;
}

export function createInitialRaceState(actualSector, options = {}) {
  const autostart = Boolean(options.autostart);
  return {
    phase: autostart ? 'playing' : 'title',
    actualSector,
    winner: null,
    playerScore: 0,
    geminiScore: 0,
    playerTimeMs: null,
    geminiElapsedMs: null,
    geminiLatencyMs: null,
    geminiPredictedSector: null,
    geminiConfidence: null,
    geminiSource: null,
    geminiMissed: false,
    missedSectors: [],
    lastMissSector: null,
  };
}

export function startRaceRound(prevState, nextActualSector) {
  return {
    ...prevState,
    phase: 'playing',
    actualSector: nextActualSector,
    winner: null,
    playerTimeMs: null,
    geminiElapsedMs: null,
    geminiLatencyMs: null,
    geminiPredictedSector: null,
    geminiConfidence: null,
    geminiSource: null,
    geminiMissed: false,
    missedSectors: [],
    lastMissSector: null,
  };
}

/**
 * Resolves a human click on a grid sector (`A1..D4`).
 * - Only acts while `state.phase === 'playing'`.
 * - If `guessedSector === state.actualSector`, the human immediately wins the race!
 * - If `guessedSector !== state.actualSector`, records a non-terminal miss on the grid
 *   so the player can keep searching.
 */
export function applyHumanSectorClick(state, guessedSector, elapsedMs) {
  if (!state || state.phase !== 'playing' || state.winner !== null) {
    return { state, event: 'ignored' };
  }

  const cleanElapsedMs = Math.max(10, Math.round(Number(elapsedMs) || 0));

  if (guessedSector === state.actualSector) {
    return {
      event: 'player_win',
      state: {
        ...state,
        phase: 'gameover',
        winner: 'player',
        playerScore: state.playerScore + 1,
        playerTimeMs: cleanElapsedMs,
        lastMissSector: null,
      },
    };
  }

  const alreadyMissed = state.missedSectors.includes(guessedSector);
  return {
    event: 'miss',
    state: {
      ...state,
      missedSectors: alreadyMissed
        ? state.missedSectors
        : [...state.missedSectors, guessedSector],
      lastMissSector: guessedSector,
    },
  };
}

/**
 * Resolves an incoming live `/api/decide` response against the active race state:
 * - If `state.phase === 'playing'`, `state.winner === null`, AND `predictedSector === state.actualSector`,
 *   Gemini Decision immediately wins the round!
 * - If `predictedSector !== state.actualSector`, records `geminiMissed: true` while leaving
 *   `phase: 'playing'` open so the human can still click `actualSector` and win!
 * - If the player already won before the live API response arrived, attaches Gemini's telemetry
 *   for the readout panel without changing `winner: 'player'`.
 */
export function applyDecisionResponse(state, response, elapsedMs) {
  if (!state || !response || typeof response !== 'object') {
    return { state, event: 'ignored' };
  }
  if (response?.telemetry?.source !== 'live') {
    return { state, event: 'ignored' };
  }

  const latencyMs = Math.max(1, Math.round(Number(response?.telemetry?.latency_ms) || 0));
  const cleanElapsedMs = Math.max(10, Math.round(Number(elapsedMs) || latencyMs));

  const sectorAns = response?.answers?.zookeeper_sector;
  const probabilities =
    sectorAns && typeof sectorAns.probabilities === 'object' && sectorAns.probabilities
      ? sectorAns.probabilities
      : {};

  let predictedSector =
    typeof sectorAns?.choice === 'string' && sectorAns.choice
      ? sectorAns.choice
      : null;

  let topProb =
    predictedSector && typeof probabilities[predictedSector] === 'number'
      ? probabilities[predictedSector]
      : typeof sectorAns?.confidence === 'number'
        ? sectorAns.confidence
        : null;

  for (const [sec, prob] of Object.entries(probabilities)) {
    if (typeof prob === 'number' && (topProb === null || prob > topProb)) {
      predictedSector = sec;
      topProb = prob;
    }
  }

  if (!predictedSector) {
    return { state, event: 'ignored' };
  }

  if (state.phase !== 'playing' || state.winner !== null) {
    return {
      event: 'telemetry_only',
      state: {
        ...state,
        geminiSource: 'live',
        geminiLatencyMs: latencyMs,
        geminiElapsedMs: cleanElapsedMs,
        geminiPredictedSector: predictedSector,
        geminiConfidence: topProb,
        geminiMissed: predictedSector !== state.actualSector,
      },
    };
  }

  if (predictedSector === state.actualSector) {
    return {
      event: 'gemini_win',
      state: {
        ...state,
        phase: 'gameover',
        winner: 'gemini',
        geminiScore: state.geminiScore + 1,
        geminiSource: 'live',
        geminiLatencyMs: latencyMs,
        geminiElapsedMs: cleanElapsedMs,
        geminiPredictedSector: predictedSector,
        geminiConfidence: topProb,
        geminiMissed: false,
        lastMissSector: null,
      },
    };
  }

  return {
    event: 'gemini_miss',
    state: {
      ...state,
      geminiSource: 'live',
      geminiLatencyMs: latencyMs,
      geminiElapsedMs: cleanElapsedMs,
      geminiPredictedSector: predictedSector,
      geminiConfidence: topProb,
      geminiMissed: true,
    },
  };
}

export function createConfettiPool(capacity = 36) {
  const pool = [];
  for (let i = 0; i < capacity; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life: 0,
      maxLife: 1,
    });
  }
  return pool;
}

export function clearConfettiPool(pool) {
  for (let i = 0; i < pool.length; i++) {
    pool[i].active = false;
    pool[i].life = 0;
  }
}

export function spawnConfettiBurst(pool, originX, originY) {
  const count = pool.length;
  for (let i = 0; i < count; i++) {
    const p = pool[i];
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.19;
    const speed = 75 + (i % 5) * 34;
    p.active = true;
    p.x = originX + ((i % 5) - 2) * 3;
    p.y = originY + ((i % 3) - 1) * 3;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed - 95;
    p.size = i % 3 === 0 ? 6 : 4;
    p.color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    p.maxLife = 0.95 + (i % 4) * 0.18;
    p.life = p.maxLife;
  }
}

export function stepConfettiPool(pool, rawDt) {
  const dt = Math.min(Math.max(0, Number(rawDt) || 0), 0.05);
  let activeCount = 0;
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      p.life = 0;
      continue;
    }
    p.vy += 240 * dt;
    p.vx *= 1 - 1.4 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    activeCount++;
  }
  return activeCount;
}
