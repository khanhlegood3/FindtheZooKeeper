import {
  ALL_ZOO_ANIMALS,
  ALL_ZOO_DECOYS,
  ALL_ZOO_PROPS,
  ALL_ZOO_VISITORS,
  ZOO_SPRITE_FOOT_ROW,
  ZOO_SPRITE_HEIGHT,
  ZOO_SPRITE_WIDTH,
  drawZooAnimalSprite,
  drawZooCrowdSprite,
  drawZooPropSprite,
  drawZookeeperSprite,
  getZooPropBounds,
  renderZookeeperPortraitBadge,
  type ZooAnimalKind,
  type ZooCrowdVariant,
  type ZooDecoyKind,
  type ZooPropKind,
  type ZooVisitorKind,
  type ZookeeperPose,
} from './zooSprites';

export {
  ALL_ZOO_ANIMALS,
  ALL_ZOO_DECOYS,
  ALL_ZOO_PROPS,
  ALL_ZOO_VISITORS,
};

export type {
  ZooAnimalKind,
  ZooCrowdVariant,
  ZooDecoyKind,
  ZooPropKind,
  ZooVisitorKind,
  ZookeeperPose,
};

export type ZooDifficulty = 'easy' | 'medium' | 'hard';
export type ZooHabitatId = 'savanna' | 'jungle' | 'polar' | 'lagoon';

export const SECTOR_ROWS = ['A', 'B', 'C', 'D'] as const;
export const SECTOR_COLS = ['1', '2', '3', '4'] as const;

export type SectorRow = (typeof SECTOR_ROWS)[number];
export type SectorCol = (typeof SECTOR_COLS)[number];
export type SectorId = `${SectorRow}${SectorCol}`;

export const ALL_SECTORS: readonly SectorId[] = [
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2', 'D3', 'D4',
] as const;

export const DIFFICULTY_VISITOR_COUNTS: Record<ZooDifficulty, number> = {
  easy: 28,
  medium: 46,
  hard: 68,
};

export const DIFFICULTY_ANIMAL_COUNTS: Record<ZooDifficulty, number> = {
  easy: 38,
  medium: 52,
  hard: 66,
};

export const DEFAULT_ZOO_WIDTH = 960;
export const DEFAULT_ZOO_HEIGHT = 600;
export const ZOO_PIXEL_SCALE = 2;
export const ZOOKEEPER_HALO_RADIUS = 48; // Strictly >= 44px unoccluded halo clearance
export const ZOOKEEPER_SECTOR_EDGE_MARGIN = 36; // Strictly >= 36px inside sector edges

export type ZooCharacterRole = 'zookeeper' | 'decoy' | 'visitor';

export interface EntityBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ZooCharacter {
  id: string;
  role: ZooCharacterRole;
  variant: 'zookeeper' | ZooCrowdVariant;
  pose?: ZookeeperPose;
  x: number;
  y: number;
  sector: SectorId;
  habitat: ZooHabitatId;
  facing: -1 | 1;
  skinColor?: string;
  hairColor?: string;
  topColor?: string;
  innerColor?: string;
  pantsColor?: string;
  accentColor?: string;
}

export interface ZooAnimalEntity {
  id: string;
  animal: ZooAnimalKind;
  habitat: ZooHabitatId;
  sector: SectorId;
  x: number;
  y: number;
  facing: -1 | 1;
}

export interface ZooPropEntity {
  id: string;
  kind: ZooPropKind;
  habitat: ZooHabitatId;
  sector: SectorId;
  x: number;
  y: number;
  facing: -1 | 1;
}

export type ZooRenderEntity =
  | { entityType: 'prop'; y: number; x: number; prop: ZooPropEntity }
  | { entityType: 'animal'; y: number; x: number; animal: ZooAnimalEntity }
  | { entityType: 'character'; y: number; x: number; character: ZooCharacter };

export interface ZooScene {
  seed: number;
  width: number;
  height: number;
  difficulty: ZooDifficulty;
  visitorCount: number;
  animalCount: number;
  trueSector: SectorId;
  decoySectors: SectorId[];
  zookeeper: ZooCharacter;
  characters: ZooCharacter[];
  animals: ZooAnimalEntity[];
  props: ZooPropEntity[];
  sortedEntities: ZooRenderEntity[];
}

export interface ZooConfig {
  width?: number;
  height?: number;
  difficulty?: ZooDifficulty;
  seed?: number;
  avoidSector?: SectorId | null;
  zookeeperPose?: ZookeeperPose;
}

export interface SectorBounds {
  sector: SectorId;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export interface PredictedSectorHighlight {
  sector: SectorId;
  probability: number;
  rank: 1 | 2 | 3;
}

export interface PixelConfettiParticle {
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

export interface ZooOverlayOptions {
  includeGrid?: boolean;
  hoveredSector?: SectorId | null;
  selectedSector?: SectorId | null;
  missedSectors?: readonly SectorId[];
  topPredictions?: readonly PredictedSectorHighlight[];
  revealTarget?: boolean;
  winnerMode?: 'player' | 'gemini' | null;
  confetti?: readonly PixelConfettiParticle[];
  pulsePhase?: number;
}

interface PoolRect {
  habitat: ZooHabitatId;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Deterministic 32-bit PRNG (Mulberry32).
 */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function snapPixel(value: number, step: number = ZOO_PIXEL_SCALE): number {
  return Math.round(value / step) * step;
}

export function isValidSectorId(value: string): value is SectorId {
  return (ALL_SECTORS as readonly string[]).includes(value);
}

export function sectorToRowCol(sector: SectorId): { row: number; col: number } {
  const row = SECTOR_ROWS.indexOf(sector[0] as SectorRow);
  const col = SECTOR_COLS.indexOf(sector[1] as SectorCol);
  if (row < 0 || col < 0) {
    throw new Error(`Invalid sector ID: ${sector}`);
  }
  return { row, col };
}

export function rowColToSector(row: number, col: number): SectorId {
  const clampedRow = Math.max(0, Math.min(3, Math.floor(row)));
  const clampedCol = Math.max(0, Math.min(3, Math.floor(col)));
  return `${SECTOR_ROWS[clampedRow]}${SECTOR_COLS[clampedCol]}`;
}

export function sectorToHabitat(sector: SectorId): ZooHabitatId {
  const { row, col } = sectorToRowCol(sector);
  if (row < 2 && col < 2) return 'savanna';
  if (row < 2 && col >= 2) return 'jungle';
  if (row >= 2 && col < 2) return 'polar';
  return 'lagoon';
}

export function getHabitatSectors(habitat: ZooHabitatId): readonly SectorId[] {
  switch (habitat) {
    case 'savanna':
      return ['A1', 'A2', 'B1', 'B2'];
    case 'jungle':
      return ['A3', 'A4', 'B3', 'B4'];
    case 'polar':
      return ['C1', 'C2', 'D1', 'D2'];
    case 'lagoon':
      return ['C3', 'C4', 'D3', 'D4'];
  }
}

export function getSectorBounds(
  sector: SectorId,
  width: number = DEFAULT_ZOO_WIDTH,
  height: number = DEFAULT_ZOO_HEIGHT,
): SectorBounds {
  const { row, col } = sectorToRowCol(sector);
  const cellW = width / 4;
  const cellH = height / 4;
  const x = col * cellW;
  const y = row * cellH;
  return {
    sector,
    row,
    col,
    x,
    y,
    width: cellW,
    height: cellH,
    cx: x + cellW * 0.5,
    cy: y + cellH * 0.5,
  };
}

export function pointToSector(
  x: number,
  y: number,
  width: number = DEFAULT_ZOO_WIDTH,
  height: number = DEFAULT_ZOO_HEIGHT,
): SectorId {
  if (width <= 0 || height <= 0) {
    return 'A1';
  }
  const safeX = Math.max(0, Math.min(width - 1e-6, x));
  const safeY = Math.max(0, Math.min(height - 1e-6, y));
  const col = Math.floor((safeX / width) * 4);
  const row = Math.floor((safeY / height) * 4);
  return rowColToSector(row, col);
}

export function getCharacterBoundingBox(
  ch: Pick<ZooCharacter, 'x' | 'y'>,
): EntityBox {
  const halfW = (ZOO_SPRITE_WIDTH * ZOO_PIXEL_SCALE) / 2; // 20px
  const topOffset = ZOO_SPRITE_FOOT_ROW * ZOO_PIXEL_SCALE; // 50px
  const bottomOffset = (ZOO_SPRITE_HEIGHT - ZOO_SPRITE_FOOT_ROW) * ZOO_PIXEL_SCALE; // 6px
  return {
    left: ch.x - halfW,
    top: ch.y - topOffset,
    right: ch.x + halfW,
    bottom: ch.y + bottomOffset,
  };
}

export function getAnimalBoundingBox(
  animal: Pick<ZooAnimalEntity, 'x' | 'y' | 'animal'>,
): EntityBox {
  const isTall = animal.animal === 'giraffe';
  const isWide =
    animal.animal === 'elephant' ||
    animal.animal === 'polar_bear' ||
    animal.animal === 'hippo' ||
    animal.animal === 'lion' ||
    animal.animal === 'tiger' ||
    animal.animal === 'zebra';
  const halfW = isWide ? 28 : 22;
  const topOffset = isTall ? 66 : 50;
  const bottomOffset = 6;
  return {
    left: animal.x - halfW,
    top: animal.y - topOffset,
    right: animal.x + halfW,
    bottom: animal.y + bottomOffset,
  };
}

export function getPropBoundingBox(
  prop: Pick<ZooPropEntity, 'x' | 'y' | 'kind'>,
): EntityBox {
  const raw = getZooPropBounds(prop.kind, ZOO_PIXEL_SCALE);
  // Normalize in case a sprite implementation returns 1x pixel dimensions
  const w = raw.width <= 36 ? raw.width * ZOO_PIXEL_SCALE : raw.width;
  const h = raw.height <= 42 ? raw.height * ZOO_PIXEL_SCALE : raw.height;
  return {
    left: prop.x - w * 0.5,
    top: prop.y - h + 6,
    right: prop.x + w * 0.5,
    bottom: prop.y + 6,
  };
}

export function boxesOverlap(a: EntityBox, b: EntityBox, margin: number = 0): boolean {
  return !(
    a.right + margin < b.left ||
    a.left - margin > b.right ||
    a.bottom + margin < b.top ||
    a.top - margin > b.bottom
  );
}

export function getTopPredictedSectors(
  probabilities: Record<string, number> | undefined | null,
  limit: number = 3,
): PredictedSectorHighlight[] {
  if (!probabilities) return [];
  const entries = ALL_SECTORS
    .map((sector) => ({
      sector,
      probability: typeof probabilities[sector] === 'number' ? probabilities[sector] : 0,
    }))
    .filter((entry) => entry.probability >= 0.015)
    .sort((a, b) => {
      if (Math.abs(b.probability - a.probability) > 1e-9) {
        return b.probability - a.probability;
      }
      return a.sector.localeCompare(b.sector);
    })
    .slice(0, limit);

  return entries.map((item, idx) => ({
    sector: item.sector,
    probability: item.probability,
    rank: (idx + 1) as 1 | 2 | 3,
  }));
}

function getHabitatPools(width: number, height: number): PoolRect[] {
  const sx = width / DEFAULT_ZOO_WIDTH;
  const sy = height / DEFAULT_ZOO_HEIGHT;
  return [
    // Savanna watering hole (top-left quadrant, clear of row A/B zookeeper safe bands)
    {
      habitat: 'savanna',
      x: snapPixel(176 * sx),
      y: snapPixel(30 * sy),
      w: snapPixel(128 * sx),
      h: snapPixel(46 * sy),
    },
    // Bamboo Jungle jade spring pond (top-right quadrant)
    {
      habitat: 'jungle',
      x: snapPixel(684 * sx),
      y: snapPixel(30 * sy),
      w: snapPixel(84 * sx),
      h: snapPixel(44 * sy),
    },
    // Polar Penguin Cove chilled turquoise pool (bottom-left quadrant)
    {
      habitat: 'polar',
      x: snapPixel(156 * sx),
      y: snapPixel(420 * sy),
      w: snapPixel(168 * sx),
      h: snapPixel(58 * sy),
    },
    // Flamingo Lagoon warm teal shallow lagoon (bottom-right quadrant)
    {
      habitat: 'lagoon',
      x: snapPixel(636 * sx),
      y: snapPixel(420 * sy),
      w: snapPixel(168 * sx),
      h: snapPixel(58 * sy),
    },
  ];
}

function getHabitatEnclosureBounds(
  habitat: ZooHabitatId,
  width: number,
  height: number,
): EntityBox {
  const sx = width / DEFAULT_ZOO_WIDTH;
  const sy = height / DEFAULT_ZOO_HEIGHT;
  const marginX = Math.round(18 * sx);
  const marginY = Math.round(18 * sy);
  const walkGapX = Math.round(34 * sx);
  const walkGapY = Math.round(28 * sy);
  const halfW = Math.round(width * 0.5);
  const halfH = Math.round(height * 0.5);

  const isLeft = habitat === 'savanna' || habitat === 'polar';
  const isTop = habitat === 'savanna' || habitat === 'jungle';

  return {
    left: isLeft ? marginX : halfW + walkGapX,
    right: isLeft ? halfW - walkGapX : width - marginX,
    top: isTop ? marginY : halfH + walkGapY,
    bottom: isTop ? halfH - walkGapY : height - marginY,
  };
}

function isInsideWaterPool(
  x: number,
  y: number,
  pools: readonly PoolRect[],
  padX: number = 28,
  padY: number = 16,
): boolean {
  for (const pool of pools) {
    if (
      x >= pool.x - padX &&
      x <= pool.x + pool.w + padX &&
      y >= pool.y - padY &&
      y <= pool.y + pool.h + padY
    ) {
      return true;
    }
  }
  return false;
}

const SKIN_TONES = [
  '#F5D0B5',
  '#E8B896',
  '#D69A6E',
  '#C48658',
  '#9E643C',
  '#6E4228',
];

const HAIR_COLORS = [
  '#1C1A18',
  '#3A281E',
  '#6B442A',
  '#B87A3D',
  '#D8A95B',
  '#8C3B2B',
  '#4B5563',
];

// Joyful zoo guest clothing palette — intentionally excludes forest/olive green
// and tan/khaki so the Zookeeper's forest-green utility vest + khaki shirt + pith hat stay 1-of-1!
const VISITOR_TOP_COLORS = [
  '#2563EB', // Bright royal blue
  '#E11D48', // Coral rose
  '#F59E0B', // Sunny marigold
  '#7C3AED', // Vivid violet
  '#0891B2', // Ocean cyan
  '#DB2777', // Berry pink
  '#EA580C', // Tangerine
  '#4F46E5', // Indigo
  '#DC2626', // Crimson red
  '#0284C7', // Sky blue
];

const VISITOR_PANTS_COLORS = [
  '#334155',
  '#1E293B',
  '#475569',
  '#374151',
  '#3F3F46',
  '#1E3A8A',
];

const HABITAT_ANIMALS: Record<ZooHabitatId, readonly ZooAnimalKind[]> = {
  savanna: ['giraffe', 'lion', 'elephant', 'zebra'],
  jungle: ['panda', 'tiger', 'monkey', 'macaw'],
  polar: ['penguin', 'polar_bear', 'seal'],
  lagoon: ['flamingo', 'tortoise', 'hippo'],
};

const HABITAT_HERD_ROTATION: Record<ZooHabitatId, readonly ZooAnimalKind[]> = {
  savanna: ['zebra', 'giraffe', 'zebra', 'lion', 'elephant', 'giraffe'],
  jungle: ['monkey', 'macaw', 'panda', 'monkey', 'tiger', 'macaw'],
  polar: ['penguin', 'seal', 'penguin', 'polar_bear', 'seal'],
  lagoon: ['flamingo', 'flamingo', 'hippo', 'tortoise', 'flamingo'],
};

const HABITAT_PROPS: Record<ZooHabitatId, readonly ZooPropKind[]> = {
  savanna: ['acacia_tree', 'kopje_rock', 'feeding_trough', 'wooden_fence', 'habitat_sign'],
  jungle: ['bamboo_clump', 'bamboo_clump', 'feeding_trough', 'wooden_fence', 'habitat_sign'],
  polar: ['ice_arch', 'feeding_trough', 'wooden_fence', 'habitat_sign'],
  lagoon: ['palm_tree', 'kopje_rock', 'feeding_trough', 'wooden_fence', 'habitat_sign'],
};

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function isNearSectorCornerBadge(
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  const sector = pointToSector(x, y, width, height);
  const bounds = getSectorBounds(sector, width, height);
  // Top-left coordinate pill occupies [bounds.x, bounds.x + 50] x [bounds.y, bounds.y + 32]
  const inLeftLabelColumn = x - 24 < bounds.x + 52;
  const headTouchesBadge = y - 56 < bounds.y + 34;
  return inLeftLabelColumn && headTouchesBadge;
}

function isClearOfZookeeper(
  candidateX: number,
  candidateY: number,
  candidateBox: EntityBox,
  zookeeper: ZooCharacter,
  zookeeperBox: EntityBox,
  extraBoxPad: number = 8,
): boolean {
  const dist = Math.hypot(candidateX - zookeeper.x, candidateY - zookeeper.y);
  if (dist < ZOOKEEPER_HALO_RADIUS) {
    return false;
  }
  return !boxesOverlap(zookeeperBox, candidateBox, extraBoxPad);
}

/**
 * Generates a deterministic, y-sorted 4-habitat pixel-art zoo scene (`960x600`, `A1..D4`)
 * with 1 guaranteed unoccluded Zookeeper (`pose: 'bucket'`) inside `trueSector`,
 * 38–66 habitat-matched animals across all 14 species, biome props, 3–4 lookalike decoys,
 * and 28–68 visitors preferentially strolling along the cobblestone walkways & viewing edges.
 */
export function generateZooScene(config: ZooConfig = {}): ZooScene {
  const width = config.width ?? DEFAULT_ZOO_WIDTH;
  const height = config.height ?? DEFAULT_ZOO_HEIGHT;
  const difficulty = config.difficulty ?? 'medium';
  const visitorCount = DIFFICULTY_VISITOR_COUNTS[difficulty];
  const targetAnimalCount = DIFFICULTY_ANIMAL_COUNTS[difficulty];
  const seed = (config.seed ?? Math.floor(Date.now() % 2147483647)) >>> 0;
  const zookeeperPose: ZookeeperPose = config.zookeeperPose ?? 'bucket';
  const rng = createRng(seed);
  const pools = getHabitatPools(width, height);

  // 1. Choose trueSector (avoiding `avoidSector` so `New zoo` always moves the Zookeeper)
  const candidateSectors = config.avoidSector
    ? ALL_SECTORS.filter((s) => s !== config.avoidSector)
    : [...ALL_SECTORS];
  const trueSector = pick(rng, candidateSectors);
  const tb = getSectorBounds(trueSector, width, height);
  const trueHabitat = sectorToHabitat(trueSector);

  // 2. Place Zookeeper strictly >= 36px inside `trueSector` edges and clear of
  //    top-left `A1..D4` badge, top-right probability pill, and all water pools.
  //    Sprite box is [x - 20, y - 50] .. [x + 20, y + 6]:
  //    For 240x150 sector, x in [tb.x + 56, tb.x + width - 56] and y in [tb.y + 86, tb.y + height - 42]
  //    keeps EVERY edge of the Zookeeper's bounding box >= 36px inside sector lines!
  const minZkX = tb.x + Math.max(56, ZOOKEEPER_SECTOR_EDGE_MARGIN + 20);
  const maxZkX = tb.x + tb.width - Math.max(56, ZOOKEEPER_SECTOR_EDGE_MARGIN + 20);
  const minZkY = tb.y + Math.max(86, ZOOKEEPER_SECTOR_EDGE_MARGIN + 50);
  const maxZkY = tb.y + tb.height - Math.max(42, ZOOKEEPER_SECTOR_EDGE_MARGIN + 6);

  let zkX = snapPixel((minZkX + maxZkX) * 0.5);
  let zkY = snapPixel((minZkY + maxZkY) * 0.5);

  for (let attempt = 0; attempt < 80; attempt++) {
    const cx = snapPixel(
      minZkX + rng() * Math.max(4, maxZkX - minZkX),
    );
    const cy = snapPixel(
      minZkY + rng() * Math.max(4, maxZkY - minZkY),
    );
    if (isNearSectorCornerBadge(cx, cy, width, height)) continue;
    if (isInsideWaterPool(cx, cy, pools, 18, 14)) continue;
    zkX = cx;
    zkY = cy;
    break;
  }

  const zookeeper: ZooCharacter = {
    id: 'char-zookeeper',
    role: 'zookeeper',
    variant: 'zookeeper',
    pose: zookeeperPose,
    x: zkX,
    y: zkY,
    sector: trueSector,
    habitat: trueHabitat,
    facing: 1,
  };
  const zookeeperBox = getCharacterBoundingBox(zookeeper);

  // 3. Place biome-matched habitat props (outside Zookeeper's halo & clear of badges)
  const props: ZooPropEntity[] = [];
  const habitats: readonly ZooHabitatId[] = ['savanna', 'jungle', 'polar', 'lagoon'];

  for (const hab of habitats) {
    const habSectors = getHabitatSectors(hab);
    const propList = HABITAT_PROPS[hab];

    for (let pIdx = 0; pIdx < propList.length; pIdx++) {
      const kind = propList[pIdx];
      for (let attempt = 0; attempt < 85; attempt++) {
        const sec = pick(rng, habSectors);
        // Keep tall trees/arches out of trueSector so nothing crowds the Zookeeper
        if (
          sec === trueSector &&
          (kind === 'acacia_tree' ||
            kind === 'bamboo_clump' ||
            kind === 'palm_tree' ||
            kind === 'ice_arch')
        ) {
          continue;
        }
        const sb = getSectorBounds(sec, width, height);
        const px = snapPixel(sb.x + 40 + rng() * Math.max(12, sb.width - 80));
        const py = snapPixel(sb.y + 62 + rng() * Math.max(12, sb.height - 76));

        if (isNearSectorCornerBadge(px, py, width, height)) continue;
        // Keep props off the central visitor promenade cross (x in 446..514, y in 268..332)
        if (Math.abs(px - width * 0.5) < 42 || Math.abs(py - height * 0.5) < 36) continue;
        if (isInsideWaterPool(px, py, pools, 26, 16)) continue;

        const candidateProp: ZooPropEntity = {
          id: `prop-${hab}-${pIdx}`,
          kind,
          habitat: hab,
          sector: sec,
          x: px,
          y: py,
          facing: rng() > 0.5 ? 1 : -1,
        };
        const propBox = getPropBoundingBox(candidateProp);

        if (!isClearOfZookeeper(px, py, propBox, zookeeper, zookeeperBox, 12)) {
          continue;
        }
        if (
          propBox.left < sb.x + 6 ||
          propBox.right > sb.x + sb.width - 6 ||
          propBox.top < sb.y + 6 ||
          propBox.bottom > sb.y + sb.height - 6
        ) {
          continue;
        }

        const tooClose = props.some(
          (existing) =>
            Math.hypot(existing.x - px, existing.y - py) < 88 ||
            boxesOverlap(getPropBoundingBox(existing), propBox, 6),
        );
        if (tooClose) continue;

        props.push(candidateProp);
        break;
      }
    }
  }

  // 4. Populate 38–66 enclosure animals across the 4 habitats (guaranteeing all 14 species!)
  const animals: ZooAnimalEntity[] = [];
  const animalSchedule: Array<{ habitat: ZooHabitatId; animal: ZooAnimalKind }> = [
    // Guaranteed 14 species first across all 4 biomes
    { habitat: 'savanna', animal: 'giraffe' },
    { habitat: 'savanna', animal: 'lion' },
    { habitat: 'savanna', animal: 'elephant' },
    { habitat: 'savanna', animal: 'zebra' },
    { habitat: 'jungle', animal: 'panda' },
    { habitat: 'jungle', animal: 'tiger' },
    { habitat: 'jungle', animal: 'monkey' },
    { habitat: 'jungle', animal: 'macaw' },
    { habitat: 'polar', animal: 'penguin' },
    { habitat: 'polar', animal: 'polar_bear' },
    { habitat: 'polar', animal: 'seal' },
    { habitat: 'lagoon', animal: 'flamingo' },
    { habitat: 'lagoon', animal: 'tortoise' },
    { habitat: 'lagoon', animal: 'hippo' },
  ];

  const habCursor: Record<ZooHabitatId, number> = {
    savanna: 0,
    jungle: 0,
    polar: 0,
    lagoon: 0,
  };
  let habCycle = 0;
  while (animalSchedule.length < targetAnimalCount) {
    const hab = habitats[habCycle % habitats.length];
    habCycle++;
    const herdRotation = HABITAT_HERD_ROTATION[hab];
    const cursor = habCursor[hab]++;
    const chosen = herdRotation[cursor % herdRotation.length];
    animalSchedule.push({ habitat: hab, animal: chosen });
  }

  for (let aIdx = 0; aIdx < animalSchedule.length; aIdx++) {
    const { habitat, animal } = animalSchedule[aIdx];
    const habSectors = getHabitatSectors(habitat);
    const enc = getHabitatEnclosureBounds(habitat, width, height);
    const isSemiAquatic =
      animal === 'flamingo' ||
      animal === 'hippo' ||
      animal === 'seal' ||
      animal === 'penguin';
    const headClearance = animal === 'giraffe' ? 62 : 48;

    for (let attempt = 0; attempt < 420; attempt++) {
      let ax: number;
      let ay: number;

      if (attempt < 180) {
        const sec = habSectors[(aIdx + attempt) % habSectors.length];
        const sb = getSectorBounds(sec, width, height);
        const minX = Math.max(enc.left + 26, sb.x + 24);
        const maxX = Math.min(enc.right - 26, sb.x + sb.width - 24);
        const minY = Math.max(enc.top + headClearance, sb.y + (attempt < 90 ? 50 : 20));
        const maxY = Math.min(enc.bottom - 8, sb.y + sb.height - 8);
        ax = snapPixel(minX + rng() * Math.max(4, maxX - minX));
        ay = snapPixel(minY + rng() * Math.max(4, maxY - minY));
      } else {
        const minX = enc.left + 24;
        const maxX = enc.right - 24;
        const minY = enc.top + headClearance - 2;
        const maxY = enc.bottom - 6;
        ax = snapPixel(minX + rng() * Math.max(4, maxX - minX));
        ay = snapPixel(minY + rng() * Math.max(4, maxY - minY));
      }

      const sec = pointToSector(ax, ay, width, height);
      if (sectorToHabitat(sec) !== habitat) continue;

      if (attempt < 340 && isNearSectorCornerBadge(ax, ay, width, height)) continue;

      if (isSemiAquatic) {
        if (isInsideWaterPool(ax, ay, pools, attempt < 180 ? 8 : -8, attempt < 180 ? 4 : -6)) {
          continue;
        }
      } else if (
        isInsideWaterPool(ax, ay, pools, attempt < 240 ? 22 : 10, attempt < 240 ? 12 : 6)
      ) {
        continue;
      }

      const candidateAnimal: ZooAnimalEntity = {
        id: `animal-${aIdx}`,
        animal,
        habitat,
        sector: sec,
        x: ax,
        y: ay,
        facing: rng() > 0.5 ? 1 : -1,
      };
      const aBox = getAnimalBoundingBox(candidateAnimal);

      // Strict >= 48px Zookeeper halo & non-overlapping clear box (never relaxed)
      if (!isClearOfZookeeper(ax, ay, aBox, zookeeper, zookeeperBox, 10)) {
        continue;
      }

      if (attempt < 100) {
        const sb = getSectorBounds(sec, width, height);
        if (
          aBox.left < sb.x + 3 ||
          aBox.right > sb.x + sb.width - 3 ||
          aBox.top < sb.y + 3 ||
          aBox.bottom > sb.y + sb.height - 3
        ) {
          continue;
        }
      }

      if (attempt < 240) {
        const hitsProp = props.some((p) => {
          const pBox = getPropBoundingBox(p);
          const trunkBox: EntityBox = {
            left: pBox.left + 4,
            top: p.y - 24,
            right: pBox.right - 4,
            bottom: pBox.bottom,
          };
          return boxesOverlap(aBox, trunkBox, 2);
        });
        if (hitsProp) continue;
      }

      const minAnimalSpacing =
        attempt < 80
          ? 42
          : attempt < 160
            ? 32
            : attempt < 250
              ? 24
              : attempt < 340
                ? 15
                : 0;
      if (minAnimalSpacing > 0) {
        const hitsAnimal = animals.some(
          (existing) => Math.hypot(existing.x - ax, existing.y - ay) < minAnimalSpacing,
        );
        if (hitsAnimal) continue;
      }

      animals.push(candidateAnimal);
      break;
    }
  }

  // 5. Place 3–4 lookalike decoys + regular zoo visitors (`visitorCount` total + 1 Zookeeper)
  const characters: ZooCharacter[] = [zookeeper];
  const halfW = Math.round(width * 0.5);
  const halfH = Math.round(height * 0.5);

  const canPlaceVisitor = (
    cx: number,
    cy: number,
    minCharDist: number,
    keepInsideCell: boolean,
    minAnimalDist: number,
  ): boolean => {
    if (cx < 22 || cx > width - 22 || cy < 56 || cy > height - 10) return false;
    if (isNearSectorCornerBadge(cx, cy, width, height)) return false;
    if (isInsideWaterPool(cx, cy, pools, 22, 12)) return false;

    const charBox = getCharacterBoundingBox({ x: cx, y: cy });
    if (!isClearOfZookeeper(cx, cy, charBox, zookeeper, zookeeperBox, 8)) {
      return false;
    }

    if (keepInsideCell) {
      const sec = pointToSector(cx, cy, width, height);
      const sb = getSectorBounds(sec, width, height);
      if (
        charBox.left < sb.x + 3 ||
        charBox.right > sb.x + sb.width - 3 ||
        charBox.top < sb.y + 3 ||
        charBox.bottom > sb.y + sb.height - 3
      ) {
        return false;
      }
    }

    for (const p of props) {
      const pBox = getPropBoundingBox(p);
      const baseBox: EntityBox = {
        left: pBox.left + 4,
        top: p.y - 24,
        right: pBox.right - 4,
        bottom: pBox.bottom,
      };
      if (boxesOverlap(charBox, baseBox, 2)) return false;
    }

    for (const a of animals) {
      if (Math.hypot(a.x - cx, a.y - cy) < minAnimalDist) {
        return false;
      }
    }

    for (const existing of characters) {
      if (existing.id === 'char-zookeeper') continue;
      if (Math.hypot(existing.x - cx, existing.y - cy) < minCharDist) return false;
    }
    return true;
  };

  // Spawn 3–4 lookalike decoys in distinct non-target sectors
  const decoyCount = difficulty === 'easy' ? 3 : 4;
  const otherSectors = ALL_SECTORS.filter((s) => s !== trueSector);
  const decoySectors: SectorId[] = [];

  for (let d = 0; d < decoyCount; d++) {
    const available = otherSectors.filter((s) => !decoySectors.includes(s));
    const chosenSector = pick(rng, available);
    const sb = getSectorBounds(chosenSector, width, height);
    const decoyKind: ZooDecoyKind = ALL_ZOO_DECOYS[d % ALL_ZOO_DECOYS.length];

    for (let attempt = 0; attempt < 150; attempt++) {
      const cx = snapPixel(sb.x + 26 + rng() * Math.max(10, sb.width - 52));
      const cy = snapPixel(sb.y + 54 + rng() * Math.max(10, sb.height - 64));
      const strictDecoyCell = attempt < 115;
      const decoyCharDist = attempt < 90 ? 24 : 16;
      const decoyAnimalDist = attempt < 85 ? 20 : 12;
      if (!canPlaceVisitor(cx, cy, decoyCharDist, strictDecoyCell, decoyAnimalDist)) {
        continue;
      }

      decoySectors.push(chosenSector);
      characters.push({
        id: `char-decoy-${d}`,
        role: 'decoy',
        variant: decoyKind,
        x: cx,
        y: cy,
        sector: chosenSector,
        habitat: sectorToHabitat(chosenSector),
        facing: rng() > 0.5 ? 1 : -1,
      });
      break;
    }
  }

  // Populate remaining zoo visitors (`visitorCount` total decoys + visitors, so `characters.length === visitorCount + 1`)
  // Preferentially bias ~84% of regular visitors onto the cobblestone cross-promenades and outer
  // enclosure viewing edges so the 4 habitats read unmistakably as animal-rich wildlife enclosures.
  const targetTotalCharacters = visitorCount + 1;
  const baseDist = difficulty === 'hard' ? 22 : difficulty === 'medium' ? 26 : 30;
  let safetyCounter = 0;
  let sectorCycle = 0;

  while (
    characters.length < targetTotalCharacters &&
    safetyCounter < targetTotalCharacters * 160
  ) {
    safetyCounter++;
    const relaxFactor =
      safetyCounter > targetTotalCharacters * 65
        ? 0.45
        : safetyCounter > targetTotalCharacters * 30
          ? 0.72
          : 1;
    const minDist = Math.max(12, baseDist * relaxFactor);

    let cx: number;
    let cy: number;
    let onWalkway = false;

    if (safetyCounter < targetTotalCharacters * 55 && rng() < 0.84) {
      onWalkway = true;
      const laneRoll = rng();
      if (laneRoll < 0.38) {
        // Central vertical cobblestone promenade along left/right fences (clear of x=halfW grid line!)
        const side = rng() < 0.5 ? -1 : 1;
        cx = snapPixel(halfW + side * (20 + rng() * 14));
        cy = snapPixel(58 + rng() * (height - 70));
      } else if (laneRoll < 0.68) {
        // Central horizontal cobblestone promenade above y=halfH grid line so sprites don't straddle B|C!
        cx = snapPixel(28 + rng() * (width - 56));
        cy = snapPixel(halfH - 24 + rng() * 18);
      } else if (laneRoll < 0.84) {
        // Left & right perimeter cobblestone viewing walkways
        const isLeft = rng() < 0.5;
        cx = snapPixel(isLeft ? 22 + rng() * 16 : width - 38 + rng() * 16);
        cy = snapPixel(60 + rng() * (height - 74));
      } else {
        // Bottom & top perimeter viewing terraces
        const isBottom = rng() < 0.72;
        cx = snapPixel(30 + rng() * (width - 60));
        cy = snapPixel(isBottom ? height - 26 + rng() * 16 : 56 + rng() * 12);
      }
    } else if (safetyCounter < targetTotalCharacters * 75) {
      const targetSec = ALL_SECTORS[sectorCycle % ALL_SECTORS.length];
      sectorCycle++;
      const sb = getSectorBounds(targetSec, width, height);
      const minY = Math.max(56, sb.y + 54);
      const maxY = Math.min(height - 10, sb.y + sb.height - 10);
      cx = snapPixel(sb.x + 24 + rng() * Math.max(8, sb.width - 48));
      cy = snapPixel(minY + rng() * Math.max(8, maxY - minY));
    } else {
      onWalkway = true;
      cx = snapPixel(24 + rng() * (width - 48));
      cy = snapPixel(58 + rng() * (height - 70));
    }

    const strictCell = !onWalkway && safetyCounter < targetTotalCharacters * 55;
    const minAnimalDist =
      safetyCounter > targetTotalCharacters * 65
        ? 12
        : onWalkway
          ? 18
          : Math.max(22, minDist * 0.85);

    if (!canPlaceVisitor(cx, cy, minDist, strictCell, minAnimalDist)) continue;

    // Orient walkway visitors toward the adjacent animal habitat they are viewing
    let facing: -1 | 1 = rng() > 0.5 ? 1 : -1;
    if (onWalkway) {
      if (cx < 46) {
        facing = 1;
      } else if (cx > width - 46) {
        facing = -1;
      } else if (Math.abs(cx - halfW) <= 36) {
        facing = cx < halfW ? -1 : 1;
      }
    }

    const visitorVariant: ZooVisitorKind = pick(rng, ALL_ZOO_VISITORS);
    const sec = pointToSector(cx, cy, width, height);
    characters.push({
      id: `char-visitor-${characters.length}`,
      role: 'visitor',
      variant: visitorVariant,
      x: cx,
      y: cy,
      sector: sec,
      habitat: sectorToHabitat(sec),
      facing,
      skinColor: pick(rng, SKIN_TONES),
      hairColor: pick(rng, HAIR_COLORS),
      topColor: pick(rng, VISITOR_TOP_COLORS),
      pantsColor: pick(rng, VISITOR_PANTS_COLORS),
      accentColor: pick(rng, VISITOR_TOP_COLORS),
    });
  }

  // 6. Strict ascending y-sort across all props, animals, and characters (painter's algorithm)
  const sortedCharacters = [...characters].sort((a, b) => a.y - b.y || a.x - b.x);
  const sortedAnimals = [...animals].sort((a, b) => a.y - b.y || a.x - b.x);
  const sortedProps = [...props].sort((a, b) => a.y - b.y || a.x - b.x);

  const sortedEntities: ZooRenderEntity[] = [
    ...sortedProps.map(
      (prop): ZooRenderEntity => ({ entityType: 'prop', y: prop.y, x: prop.x, prop }),
    ),
    ...sortedAnimals.map(
      (animal): ZooRenderEntity => ({
        entityType: 'animal',
        y: animal.y,
        x: animal.x,
        animal,
      }),
    ),
    ...sortedCharacters.map(
      (character): ZooRenderEntity => ({
        entityType: 'character',
        y: character.y,
        x: character.x,
        character,
      }),
    ),
  ].sort((a, b) => a.y - b.y || a.x - b.x);

  return {
    seed,
    width,
    height,
    difficulty,
    visitorCount: sortedCharacters.length - 1,
    animalCount: sortedAnimals.length,
    trueSector,
    decoySectors,
    zookeeper,
    characters: sortedCharacters,
    animals: sortedAnimals,
    props: sortedProps,
    sortedEntities,
  };
}

function drawSteppedPixelPool(
  ctx: CanvasRenderingContext2D,
  pool: PoolRect,
  rimColor: string,
  outerWater: string,
  innerWater: string,
  highlightColor: string,
): void {
  const { x, y, w, h } = pool;
  // Stepped pixel oval shoreline rim
  ctx.fillStyle = rimColor;
  ctx.fillRect(x + 12, y - 4, w - 24, h + 8);
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  ctx.fillRect(x - 2, y + 12, w + 4, h - 24);

  // Outer shallow water shelf
  ctx.fillStyle = outerWater;
  ctx.fillRect(x + 14, y, w - 28, h);
  ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  ctx.fillRect(x, y + 14, w, h - 28);

  // Deeper inner basin
  ctx.fillStyle = innerWater;
  ctx.fillRect(x + 22, y + 8, w - 44, h - 16);
  ctx.fillRect(x + 12, y + 16, w - 24, h - 32);

  // Crisp pixel water ripples
  ctx.fillStyle = highlightColor;
  ctx.fillRect(x + 28, y + 16, 14, 2);
  ctx.fillRect(x + 32, y + 20, 8, 2);
  ctx.fillRect(x + w - 52, y + h - 20, 16, 2);
  ctx.fillRect(x + Math.floor(w * 0.48), y + Math.floor(h * 0.52), 12, 2);
}

function drawEnclosureBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  // Low warm stone curb + timber rail with post caps every 36px
  ctx.fillStyle = '#D5C7AD';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

  ctx.fillStyle = '#8C6846';
  ctx.fillRect(x, y, w, 4);
  ctx.fillRect(x, y + h - 4, w, 4);
  ctx.fillRect(x, y, 4, h);
  ctx.fillRect(x + w - 4, y, 4, h);

  ctx.fillStyle = '#6B4C30';
  for (let px = x; px <= x + w - 6; px += 36) {
    ctx.fillRect(px, y - 2, 6, 6);
    ctx.fillRect(px, y + h - 4, 6, 6);
  }
  for (let py = y + 36; py <= y + h - 36; py += 36) {
    ctx.fillRect(x - 2, py, 6, 6);
    ctx.fillRect(x + w - 4, py, 6, 6);
  }
}

/**
 * Renders the 4-habitat pixel-art zoo floor (`imageSmoothingEnabled = false`):
 * - Winding sandy/cobblestone visitor walkways & central plaza medallion
 * - Top-Left (`A1,A2,B1,B2`): Golden Savanna + watering hole
 * - Top-Right (`A3,A4,B3,B4`): Bamboo Jungle + jade spring pond
 * - Bottom-Left (`C1,C2,D1,D2`): Polar Penguin Cove + turquoise pool & snow/ice ledges
 * - Bottom-Right (`C3,C4,D3,D4`): Flamingo Lagoon + warm teal lily-pad lagoon & sandy banks
 */
function drawPixelZooBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.imageSmoothingEnabled = false;
  const halfW = Math.round(width * 0.5);
  const halfH = Math.round(height * 0.5);
  const pools = getHabitatPools(width, height);

  // 1. Base cobblestone & sandy visitor promenade across the zoo
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(0, 0, width, height);

  const paverW = 32;
  const paverH = 24;
  ctx.fillStyle = '#E6DBC3';
  for (let py = 0; py < height; py += paverH) {
    const rowIdx = Math.floor(py / paverH);
    for (let px = (rowIdx % 2) * paverW; px < width; px += paverW * 2) {
      ctx.fillRect(px, py, paverW, paverH);
    }
  }
  ctx.fillStyle = '#DAD0B7';
  for (let gx = paverW; gx < width; gx += paverW) {
    ctx.fillRect(gx, 0, 2, height);
  }
  for (let gy = paverH; gy < height; gy += paverH) {
    ctx.fillRect(0, gy, width, 2);
  }

  const margin = Math.round(18 * (width / DEFAULT_ZOO_WIDTH));
  const walkGapX = Math.round(34 * (width / DEFAULT_ZOO_WIDTH));
  const walkGapY = Math.round(28 * (height / DEFAULT_ZOO_HEIGHT));

  const leftW = halfW - walkGapX - margin;
  const rightX = halfW + walkGapX;
  const rightW = width - rightX - margin;
  const topH = halfH - walkGapY - margin;
  const botY = halfH + walkGapY;
  const botH = height - botY - margin;

  // -------------------------------------------------------------------------
  // Habitat 1 (Top-Left): Golden Savanna (A1, A2, B1, B2)
  // -------------------------------------------------------------------------
  drawEnclosureBorder(ctx, margin, margin, leftW, topH);
  ctx.fillStyle = '#F3E2A6';
  ctx.fillRect(margin + 4, margin + 4, leftW - 8, topH - 8);

  // Dappled warm goldenrod savanna grass patches
  ctx.fillStyle = '#EAD388';
  ctx.fillRect(margin + 24, margin + 22, 118, 64);
  ctx.fillRect(margin + 56, margin + 128, 156, 76);
  ctx.fillRect(margin + 258, margin + 96, 138, 92);

  // Winding dusty safari trail inside Savanna
  ctx.fillStyle = '#E5CB93';
  for (let s = 0; s < 10; s++) {
    const sx = margin + 28 + s * 38;
    const sy = margin + 178 + Math.round(Math.sin(s * 0.7) * 14);
    ctx.fillRect(sx, sy, 42, 16);
  }

  // Dry savanna grass tufts
  ctx.fillStyle = '#CFAF56';
  const savannaTufts = [
    [64, 52], [134, 98], [88, 198], [218, 148], [344, 62], [388, 184], [296, 224],
  ];
  for (const [tx, ty] of savannaTufts) {
    if (tx < halfW - 36 && ty < halfH - 32) {
      ctx.fillRect(tx, ty, 6, 2);
      ctx.fillRect(tx + 2, ty - 2, 2, 2);
    }
  }

  // Savanna watering hole
  drawSteppedPixelPool(ctx, pools[0], '#E4C370', '#69C3D6', '#48A5BE', '#E4FAFD');

  // -------------------------------------------------------------------------
  // Habitat 2 (Top-Right): Bamboo Jungle (A3, A4, B3, B4)
  // -------------------------------------------------------------------------
  drawEnclosureBorder(ctx, rightX, margin, rightW, topH);
  ctx.fillStyle = '#C8E7B2';
  ctx.fillRect(rightX + 4, margin + 4, rightW - 8, topH - 8);

  // Lush emerald-moss clearings (light enough that forest-green Zookeeper vest pops!)
  ctx.fillStyle = '#B5DC9B';
  ctx.fillRect(rightX + 26, margin + 30, 132, 74);
  ctx.fillRect(rightX + 210, margin + 94, 168, 86);
  ctx.fillRect(rightX + 68, margin + 152, 142, 72);

  // Stepping-stone garden path across Bamboo Jungle
  ctx.fillStyle = '#E3DCC8';
  for (let s = 0; s < 8; s++) {
    const stX = rightX + 36 + s * 46;
    const stY = margin + 124 + Math.round(Math.cos(s * 0.8) * 18);
    ctx.fillRect(stX, stY, 22, 12);
    ctx.fillStyle = '#CEC5AD';
    ctx.fillRect(stX + 2, stY + 10, 18, 2);
    ctx.fillStyle = '#E3DCC8';
  }

  // Tropical leaf tufts
  ctx.fillStyle = '#8BC46A';
  const jungleTufts = [
    [rightX + 48, 62], [rightX + 148, 108], [rightX + 312, 58],
    [rightX + 366, 178], [rightX + 118, 218], [rightX + 264, 212],
  ];
  for (const [tx, ty] of jungleTufts) {
    if (tx < width - 28 && ty < halfH - 32) {
      ctx.fillRect(tx, ty, 6, 2);
      ctx.fillRect(tx, ty - 2, 2, 2);
      ctx.fillRect(tx + 4, ty - 2, 2, 2);
    }
  }

  // Bamboo Jungle jade spring pond
  drawSteppedPixelPool(ctx, pools[1], '#B7D3A8', '#4FD1C5', '#319795', '#E6FFFA');

  // -------------------------------------------------------------------------
  // Habitat 3 (Bottom-Left): Polar Penguin Cove (C1, C2, D1, D2)
  // -------------------------------------------------------------------------
  drawEnclosureBorder(ctx, margin, botY, leftW, botH);
  ctx.fillStyle = '#EDF6FC';
  ctx.fillRect(margin + 4, botY + 4, leftW - 8, botH - 8);

  // Sculpted pale-ice ledges & bevels
  ctx.fillStyle = '#DAECF8';
  ctx.fillRect(margin + 18, botY + 16, 168, 64);
  ctx.fillRect(margin + 236, botY + 22, 174, 58);
  ctx.fillRect(margin + 28, botY + 172, 376, 62);
  ctx.fillStyle = '#B6D7EE';
  ctx.fillRect(margin + 18, botY + 78, 168, 4);
  ctx.fillRect(margin + 236, botY + 78, 174, 4);
  ctx.fillRect(margin + 28, botY + 172, 376, 4);

  // Chilled turquoise penguin pool + floating ice floe
  drawSteppedPixelPool(ctx, pools[2], '#CBE7F8', '#38BDF8', '#0284C7', '#FFFFFF');
  ctx.fillStyle = '#F0F9FF';
  ctx.fillRect(pools[2].x + 68, pools[2].y + 22, 28, 12);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(pools[2].x + 68, pools[2].y + 32, 28, 2);

  // Crisp white snow sparkles
  ctx.fillStyle = '#FFFFFF';
  const snowGlints = [
    [68, botY + 42], [136, botY + 56], [336, botY + 46], [92, botY + 206], [362, botY + 202],
  ];
  for (const [sx, sy] of snowGlints) {
    if (sx < halfW - 36 && sy < height - 24) {
      ctx.fillRect(sx, sy, 4, 4);
    }
  }

  // -------------------------------------------------------------------------
  // Habitat 4 (Bottom-Right): Flamingo Lagoon (C3, C4, D3, D4)
  // -------------------------------------------------------------------------
  drawEnclosureBorder(ctx, rightX, botY, rightW, botH);
  ctx.fillStyle = '#F7E9C6';
  ctx.fillRect(rightX + 4, botY + 4, rightW - 8, botH - 8);

  // Coastal palm-grass pockets around the warm sandy banks
  ctx.fillStyle = '#D7EDBE';
  ctx.fillRect(rightX + 16, botY + 14, 134, 58);
  ctx.fillRect(rightX + rightW - 154, botY + 14, 138, 62);
  ctx.fillRect(rightX + rightW - 168, botY + botH - 72, 152, 56);

  // Warm sandbar ripples
  ctx.fillStyle = '#EBD6A2';
  ctx.fillRect(rightX + 44, botY + 178, 148, 44);
  ctx.fillRect(rightX + 172, botY + 28, 112, 42);

  // Warm teal shallow lagoon + pixel lily pads & pink lotus blossoms
  drawSteppedPixelPool(ctx, pools[3], '#ECD49B', '#2DD4BF', '#0D9488', '#CCFBF1');
  const lilyPads = [
    [pools[3].x + 26, pools[3].y + 18, true],
    [pools[3].x + 64, pools[3].y + 36, false],
    [pools[3].x + 114, pools[3].y + 16, true],
    [pools[3].x + 132, pools[3].y + 38, false],
    [pools[3].x + 86, pools[3].y + 22, false],
  ] as const;
  for (const [lx, ly, hasFlower] of lilyPads) {
    ctx.fillStyle = '#4ADE80';
    ctx.fillRect(lx, ly, 10, 6);
    ctx.fillStyle = '#16A34A';
    ctx.fillRect(lx + 2, ly + 4, 6, 2);
    if (hasFlower) {
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(lx + 4, ly - 2, 4, 4);
      ctx.fillStyle = '#FFE4E6';
      ctx.fillRect(lx + 4, ly - 2, 2, 2);
    }
  }

  // -------------------------------------------------------------------------
  // Winding Central Promenade Curves & Compass Plaza Medallion
  // -------------------------------------------------------------------------
  ctx.fillStyle = '#F5EFE0';
  for (let wy = margin; wy < height - margin; wy += 8) {
    const wave = Math.round(Math.sin(wy / 90) * 2) * 2;
    ctx.fillRect(halfW - 22 + wave, wy, 44, 8);
  }
  for (let wx = margin; wx < width - margin; wx += 8) {
    const wave = Math.round(Math.cos(wx / 115) * 2) * 2;
    ctx.fillRect(wx, halfH - 18 + wave, 8, 36);
  }

  // Central octagonal sandstone plaza around (halfW, halfH) — calm neutral stone so grid lines stay crisp
  ctx.fillStyle = '#D8C9AE';
  ctx.fillRect(halfW - 44, halfH - 36, 88, 72);
  ctx.fillRect(halfW - 36, halfH - 42, 72, 84);
  ctx.fillStyle = '#F5EFE2';
  ctx.fillRect(halfW - 40, halfH - 32, 80, 64);
  ctx.fillRect(halfW - 32, halfH - 38, 64, 76);
  ctx.fillStyle = '#E6DBC4';
  ctx.fillRect(halfW - 18, halfH - 14, 36, 28);
}

function drawSectorGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const cellW = width / 4;
  const cellH = height / 4;

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Crisp pixel-aligned dual-contrast 4x4 grid lines (matching crowdEngine.ts)
  for (let i = 1; i < 4; i++) {
    const gx = Math.round(i * cellW);
    const gy = Math.round(i * cellH);

    // Outer white contrast halo
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillRect(gx - 2, 0, 4, height);
    ctx.fillRect(0, gy - 2, width, 4);

    // Inner dark slate 2px line
    ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
    ctx.fillRect(gx - 1, 0, 2, height);
    ctx.fillRect(0, gy - 1, width, 2);
  }

  // Clean Google Sans Flex / Inter 11.5px bold sector coordinate badges (`A1`..`D4`)
  ctx.font = '700 11.5px "Google Sans Flex", "Google Sans", Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const sector of ALL_SECTORS) {
    const b = getSectorBounds(sector, width, height);
    const bx = Math.round(b.x + 6);
    const by = Math.round(b.y + 6);
    const bw = 34;
    const bh = 20;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(bx, by, bw, bh);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(sector, bx + bw * 0.5, by + bh * 0.5 + 0.5);
  }
  ctx.restore();
}

function drawInteractiveOverlays(
  ctx: CanvasRenderingContext2D,
  scene: ZooScene,
  options: ZooOverlayOptions,
): void {
  const { width, height } = scene;
  const pulse = options.pulsePhase ?? 0;

  // 1. Missed human guesses (subtle coral wash + pixel frame)
  if (options.missedSectors && options.missedSectors.length > 0) {
    for (const sector of options.missedSectors) {
      const b = getSectorBounds(sector, width, height);
      ctx.save();
      ctx.fillStyle = 'rgba(220, 38, 38, 0.10)';
      ctx.fillRect(b.x + 2, b.y + 2, b.width - 4, b.height - 4);
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.6)';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x + 3, b.y + 3, b.width - 6, b.height - 6);
      ctx.restore();
    }
  }

  // 2. Crisp spotlight & pixel radar reticle / celebration halo around the Zookeeper once resolved
  if (options.revealTarget) {
    const zx = Math.round(scene.zookeeper.x);
    const zy = Math.round(scene.zookeeper.y - 24);
    const isGeminiWin = options.winnerMode === 'gemini';
    const ringRadius = 32 + Math.round(Math.sin(pulse * Math.PI * 2) * 2);

    ctx.save();
    // Warm sunlit stepped-pixel spotlight aura behind Zookeeper
    const auraSpan = ringRadius + 4;
    ctx.fillStyle = isGeminiWin
      ? 'rgba(217, 119, 6, 0.18)'
      : 'rgba(45, 106, 79, 0.20)';
    ctx.fillRect(zx - auraSpan + 10, zy - auraSpan, (auraSpan - 10) * 2, auraSpan * 2);
    ctx.fillRect(zx - auraSpan, zy - auraSpan + 10, auraSpan * 2, (auraSpan - 10) * 2);

    // High-contrast white outer halo + themed inner ring
    ctx.strokeStyle = '#FFFDF8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(zx, zy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isGeminiWin ? '#EA580C' : '#2D6A4F';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(zx, zy, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Pixel radar reticle crosshairs when Decision API locks onto the Zookeeper
    if (isGeminiWin) {
      const tickInner = ringRadius - 6;
      const tickOuter = ringRadius + 10;
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(zx - 2, zy - tickOuter - 1, 4, tickOuter - tickInner + 2);
      ctx.fillRect(zx - 2, zy + tickInner - 1, 4, tickOuter - tickInner + 2);
      ctx.fillRect(zx - tickOuter - 1, zy - 2, tickOuter - tickInner + 2, 4);
      ctx.fillRect(zx + tickInner - 1, zy - 2, tickOuter - tickInner + 2, 4);

      ctx.fillStyle = '#EA580C';
      ctx.fillRect(zx - 1, zy - tickOuter, 2, tickOuter - tickInner);
      ctx.fillRect(zx - 1, zy + tickInner, 2, tickOuter - tickInner);
      ctx.fillRect(zx - tickOuter, zy - 1, tickOuter - tickInner, 2);
      ctx.fillRect(zx + tickInner, zy - 1, tickOuter - tickInner, 2);
    } else if (options.winnerMode === 'player') {
      // Pixel 4-point star glints around Zookeeper
      const starOffsets = [
        [-36, -28],
        [34, -26],
        [-32, 22],
        [36, 20],
      ];
      for (let i = 0; i < starOffsets.length; i++) {
        const [ox, oy] = starOffsets[i];
        const bob = Math.round(Math.sin((pulse + i * 0.25) * Math.PI * 2) * 2);
        const sx = zx + ox;
        const sy = zy + oy + bob;
        ctx.fillStyle = '#FFFDF8';
        ctx.fillRect(sx - 1, sy - 5, 2, 10);
        ctx.fillRect(sx - 5, sy - 1, 10, 2);
        ctx.fillStyle = i % 2 === 0 ? '#D97706' : '#2D6A4F';
        ctx.fillRect(sx - 1, sy - 3, 2, 6);
        ctx.fillRect(sx - 3, sy - 1, 6, 2);
      }
    }
    ctx.restore();
  }

  // 3. Pooled celebratory pixel confetti / sparkles on Player win
  //    Rendered underneath predicted sector pills & badges so digits stay 100% unobstructed!
  if (options.confetti && options.confetti.length > 0) {
    ctx.save();
    for (let i = 0; i < options.confetti.length; i++) {
      const p = options.confetti[i];
      if (!p.active || p.life <= 0) continue;
      const px = snapPixel(p.x, 2);
      const py = snapPixel(p.y, 2);
      ctx.fillStyle = '#111827';
      ctx.fillRect(px - 1, py - 1, p.size + 2, p.size + 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, p.size, p.size);
    }
    ctx.restore();
  }

  // 4. Top 3 predicted sectors from Gemini Decision (botanical/amber radar tint + corner brackets + crisp pill)
  if (options.topPredictions && options.topPredictions.length > 0) {
    for (const pred of options.topPredictions) {
      const b = getSectorBounds(pred.sector, width, height);
      const isPrimary = pred.rank === 1;
      const isTrueMatch = pred.sector === scene.trueSector;
      const primaryStroke = isTrueMatch ? '#1B6B3A' : '#8A5100';
      ctx.save();

      ctx.fillStyle = isPrimary
        ? isTrueMatch
          ? 'rgba(27, 107, 58, 0.14)'
          : 'rgba(138, 81, 0, 0.12)'
        : pred.rank === 2
          ? 'rgba(62, 102, 80, 0.09)'
          : 'rgba(62, 102, 80, 0.05)';
      ctx.fillRect(b.x + 2, b.y + 2, b.width - 4, b.height - 4);

      ctx.strokeStyle = isPrimary ? primaryStroke : 'rgba(62, 102, 80, 0.72)';
      ctx.lineWidth = isPrimary ? 3 : 2;
      if (!isPrimary) {
        ctx.setLineDash([8, 5]);
      }
      ctx.strokeRect(b.x + 3, b.y + 3, b.width - 6, b.height - 6);
      ctx.setLineDash([]);

      if (isPrimary) {
        const bracket = 18 + Math.round(Math.sin(pulse * Math.PI * 2) * 3);
        const pad = 9;
        ctx.strokeStyle = primaryStroke;
        ctx.lineWidth = 3;
        ctx.beginPath();
        // Top-right bracket
        ctx.moveTo(b.x + b.width - pad - bracket, b.y + pad + 24);
        ctx.lineTo(b.x + b.width - pad, b.y + pad + 24);
        ctx.lineTo(b.x + b.width - pad, b.y + pad + 24 + bracket);
        // Bottom-right bracket
        ctx.moveTo(b.x + b.width - pad - bracket, b.y + b.height - pad);
        ctx.lineTo(b.x + b.width - pad, b.y + b.height - pad);
        ctx.lineTo(b.x + b.width - pad, b.y + b.height - pad - bracket);
        // Bottom-left bracket
        ctx.moveTo(b.x + pad + bracket, b.y + b.height - pad);
        ctx.lineTo(b.x + pad, b.y + b.height - pad);
        ctx.lineTo(b.x + pad, b.y + b.height - pad - bracket);
        // Top-left bracket below sector badge
        ctx.moveTo(b.x + pad, b.y + pad + 24 + bracket);
        ctx.lineTo(b.x + pad, b.y + pad + 24);
        ctx.lineTo(b.x + pad + bracket, b.y + pad + 24);
        ctx.stroke();
      }

      // Probability pill in top-right corner of predicted sector
      const probText = `${pred.sector} · ${pred.probability.toFixed(2)}`;
      ctx.font = '700 11.5px "Google Sans Flex", "Google Sans", Inter, system-ui, sans-serif';
      const pillW = Math.round(Math.max(70, ctx.measureText(probText).width + 14));
      const pillH = 20;
      const px = Math.round(b.x + b.width - pillW - 6);
      const py = Math.round(b.y + 6);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px - 1, py - 1, pillW + 2, pillH + 2);
      ctx.fillStyle = isPrimary ? primaryStroke : '#1E293B';
      ctx.fillRect(px, py, pillW, pillH);

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(probText, px + pillW * 0.5, py + pillH * 0.5 + 0.5);

      ctx.restore();
    }
  }

  // 5. Hovered sector cursor frame
  if (options.hoveredSector) {
    const b = getSectorBounds(options.hoveredSector, width, height);
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 106, 79, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x + 2, b.y + 2, b.width - 4, b.height - 4);
    ctx.restore();
  }
}

/**
 * Renders the complete 4-habitat pixel-art zoo scene onto a 2D canvas context
 * with `ctx.imageSmoothingEnabled = false`.
 */
export function renderZooScene(
  ctx: CanvasRenderingContext2D,
  scene: ZooScene,
  options: ZooOverlayOptions = {},
): void {
  const includeGrid = options.includeGrid ?? true;
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  drawPixelZooBackdrop(ctx, scene.width, scene.height);

  // Subtle sunlit sandy keeper footpath pad beneath the Zookeeper so hat, forest-green vest,
  // and silver bucket with orange carrot have crisp contrast in every biome (especially Jungle)
  ctx.fillStyle = 'rgba(250, 243, 224, 0.62)';
  ctx.fillRect(scene.zookeeper.x - 16, scene.zookeeper.y - 30, 32, 36);
  ctx.fillRect(scene.zookeeper.x - 20, scene.zookeeper.y - 22, 40, 24);

  for (const entity of scene.sortedEntities) {
    if (entity.entityType === 'prop') {
      drawZooPropSprite(ctx, entity.prop.kind, entity.prop.x, entity.prop.y, {
        pixelScale: ZOO_PIXEL_SCALE,
        facing: entity.prop.facing,
      });
    } else if (entity.entityType === 'animal') {
      drawZooAnimalSprite(ctx, entity.animal.animal, entity.animal.x, entity.animal.y, {
        pixelScale: ZOO_PIXEL_SCALE,
        facing: entity.animal.facing,
      });
    } else {
      const ch = entity.character;
      if (ch.role === 'zookeeper') {
        drawZookeeperSprite(ctx, ch.x, ch.y, {
          pixelScale: ZOO_PIXEL_SCALE,
          pose: ch.pose ?? 'bucket',
          facing: ch.facing,
        });
      } else {
        drawZooCrowdSprite(ctx, ch.variant as ZooCrowdVariant, ch.x, ch.y, {
          pixelScale: ZOO_PIXEL_SCALE,
          facing: ch.facing,
          skinColor: ch.skinColor,
          hairColor: ch.hairColor,
          topColor: ch.topColor,
          innerColor: ch.innerColor,
          pantsColor: ch.pantsColor,
          accentColor: ch.accentColor,
        });
      }
    }
  }

  if (includeGrid) {
    drawSectorGrid(ctx, scene.width, scene.height);
  }

  drawInteractiveOverlays(ctx, scene, options);
  ctx.restore();
}

/**
 * Renders a razor-sharp zoomed pixel-art portrait of the Zookeeper (`60x60` at 3x scale).
 */
export function renderZookeeperPortrait(
  ctx: CanvasRenderingContext2D,
  size: number,
  pose: ZookeeperPose = 'bucket',
): void {
  renderZookeeperPortraitBadge(ctx, size, pose);
}
