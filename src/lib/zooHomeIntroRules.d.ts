import type { ZooDecoyKind, ZookeeperPose } from '../game/zooSprites';

export type IntroBeatPhase = 'sliding' | 'verdict';

export interface IntroReelState {
  index: number;
  phase: IntroBeatPhase;
  cycleKey: number;
}

export interface ZooIntroSampleConfig {
  id: string;
  seed: number;
  kind: 'zookeeper' | 'empty';
  probability: number;
  latencyMs: number;
}

export interface ZookeeperShowcasePoseSpec {
  pose: ZookeeperPose;
  label: string;
}

export interface ZooIntroLookalikeSpec {
  variant: ZooDecoyKind;
  label: string;
  detail: string;
}

export const INTRO_SLIDE_MS: number;
export const INTRO_VERDICT_HOLD_MS: number;
export const INTRO_KEEPER_POSE_MS: number;
export const INTRO_KEEPER_BOB_MS: number;
export const ZOOKEEPER_SHOWCASE_POSES: readonly ZookeeperShowcasePoseSpec[];
export const ZOO_INTRO_LOOKALIKES: readonly ZooIntroLookalikeSpec[];
export const ZOO_INTRO_SAMPLE_CONFIGS: readonly ZooIntroSampleConfig[];

export function shouldSkipIntroFromSearch(search: string): boolean;
export function createIntroReelState(
  initialIndex?: number,
  reducedMotion?: boolean,
): IntroReelState;
export function stepIntroReelState(
  state: IntroReelState,
  totalItems: number,
): IntroReelState;
export function selectIntroDemoIndex(
  state: IntroReelState,
  targetIndex: number,
  totalItems: number,
  reducedMotion?: boolean,
): IntroReelState;
export function stepKeeperShowcasePoseIndex(
  currentIndex: number,
  totalPoses?: number,
): number;
