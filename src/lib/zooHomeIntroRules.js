export const INTRO_SLIDE_MS = 620;
export const INTRO_VERDICT_HOLD_MS = 2600;
export const INTRO_KEEPER_POSE_MS = 1280;
export const INTRO_KEEPER_BOB_MS = 180;

export const ZOOKEEPER_SHOWCASE_POSES = [
  { pose: 'bucket', label: 'Feed bucket' },
  { pose: 'wave', label: 'Friendly wave' },
  { pose: 'keys', label: 'Enclosure keys' },
];

export const ZOO_INTRO_LOOKALIKES = [
  {
    variant: 'decoy_safari_tourist',
    label: 'Safari tourist',
    detail: 'Red floral shirt',
  },
  {
    variant: 'decoy_park_botanist',
    label: 'Park botanist',
    detail: 'Watering can',
  },
  {
    variant: 'decoy_junior_scout',
    label: 'Junior scout',
    detail: 'Orange scarf',
  },
];

export const ZOO_INTRO_SAMPLE_CONFIGS = [
  {
    id: 'zoo-sample-1',
    seed: 20261101,
    kind: 'zookeeper',
    probability: 0.96,
    latencyMs: 394,
  },
  {
    id: 'zoo-sample-2',
    seed: 20261101,
    kind: 'empty',
    probability: 0.02,
    latencyMs: 382,
  },
  {
    id: 'zoo-sample-3',
    seed: 20261119,
    kind: 'zookeeper',
    probability: 0.94,
    latencyMs: 408,
  },
];

export function shouldSkipIntroFromSearch(search) {
  const params = new URLSearchParams(search || '');
  const raw = (params.get('autostart') || '').trim().toLowerCase();
  return raw === '1' || raw === 'true';
}

export function createIntroReelState(initialIndex = 0, reducedMotion = false) {
  return {
    index: Math.max(0, Math.trunc(initialIndex)),
    phase: reducedMotion ? 'verdict' : 'sliding',
    cycleKey: 0,
  };
}

export function stepIntroReelState(state, totalItems) {
  const safeTotal = Math.max(1, Math.trunc(totalItems));
  if (state.phase === 'sliding') {
    return {
      ...state,
      phase: 'verdict',
    };
  }
  return {
    index: (state.index + 1) % safeTotal,
    phase: 'sliding',
    cycleKey: state.cycleKey + 1,
  };
}

export function selectIntroDemoIndex(
  state,
  targetIndex,
  totalItems,
  reducedMotion = false,
) {
  const safeTotal = Math.max(1, Math.trunc(totalItems));
  const clamped = ((Math.trunc(targetIndex) % safeTotal) + safeTotal) % safeTotal;
  return {
    index: clamped,
    phase: reducedMotion ? 'verdict' : 'sliding',
    cycleKey: state.cycleKey + 1,
  };
}

export function stepKeeperShowcasePoseIndex(
  currentIndex,
  totalPoses = ZOOKEEPER_SHOWCASE_POSES.length,
) {
  const safeTotal = Math.max(1, Math.trunc(totalPoses));
  const normalized = ((Math.trunc(currentIndex) % safeTotal) + safeTotal) % safeTotal;
  return (normalized + 1) % safeTotal;
}
