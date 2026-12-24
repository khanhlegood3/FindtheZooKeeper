import type { DecisionResponse } from '../types/decisions';

export type HeadStartMode = 'raw' | 'fair';
export type RacePhase = 'title' | 'playing' | 'gameover';
export type RaceWinner = 'player' | 'gemini' | null;
export type OutcomeBannerDock = 'top' | 'bottom';
export type PlayViewportTier = 'sm' | 'md' | 'lg' | 'xl';

export interface PlayViewportLayout {
  tier: PlayViewportTier;
  maxWidthPx: number;
  portraitSizePx: 60 | 80;
}

export interface ZooRaceState {
  phase: RacePhase;
  actualSector: string;
  winner: RaceWinner;
  playerScore: number;
  geminiScore: number;
  playerTimeMs: number | null;
  geminiElapsedMs: number | null;
  geminiLatencyMs: number | null;
  geminiPredictedSector: string | null;
  geminiConfidence: number | null;
  geminiSource: 'live' | null;
  geminiMissed: boolean;
  missedSectors: string[];
  lastMissSector: string | null;
}

export interface ConfettiParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export const RAW_HEAD_START_MS: number;
export const FAIR_FIGHT_HEAD_START_MS: number;
export const RACE_HEAD_START_MS: number;

export function resolvePlayViewportTier(vw: number, vh: number): PlayViewportTier;
export function resolvePlayViewportLayout(
  vw: number,
  vh: number,
): PlayViewportLayout;
export function resolveZooCanvasRenderScale(clientWidth: number): 2 | 3;

export function getHeadStartDelayMs(mode: HeadStartMode): number;
export function formatStopwatchSeconds(elapsedMs: number): string;
export function getOutcomeBannerDock(sector: string): OutcomeBannerDock;
export function formatOutcomeBannerText(state: ZooRaceState): string;
export function formatOutcomeTitle(state: ZooRaceState): string;
export function formatOutcomeDetail(state: ZooRaceState): string;
export function createInitialRaceState(
  actualSector: string,
  options?: { autostart?: boolean },
): ZooRaceState;
export function startRaceRound(
  prevState: ZooRaceState,
  nextActualSector: string,
): ZooRaceState;
export function applyHumanSectorClick(
  state: ZooRaceState,
  guessedSector: string,
  elapsedMs: number,
): {
  state: ZooRaceState;
  event: 'ignored' | 'player_win' | 'miss';
};
export function applyDecisionResponse(
  state: ZooRaceState,
  response: DecisionResponse,
  elapsedMs: number,
): {
  state: ZooRaceState;
  event: 'ignored' | 'telemetry_only' | 'gemini_win' | 'gemini_miss';
};
export function createConfettiPool(capacity?: number): ConfettiParticle[];
export function clearConfettiPool(pool: ConfettiParticle[]): void;
export function spawnConfettiBurst(
  pool: ConfettiParticle[],
  originX: number,
  originY: number,
): void;
export function stepConfettiPool(pool: ConfettiParticle[], rawDt: number): number;
