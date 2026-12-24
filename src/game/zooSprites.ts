/**
 * High-craft legal-safe pixel-art sprite library for "Where's the Zookeeper?".
 *
 * Zero external dependencies. Every sprite (Zookeeper poses, 10 zoo animals,
 * 4 lookalike decoys, 8 visitor archetypes, and 8 habitat props) is authored on
 * an indexed character grid mapped to multi-tone hex palettes, pre-rendered once
 * onto tiny 1x offscreen canvases in browser environments (with horizontal
 * run-length `fillRect` stamping in headless/Node environments) so rendering
 * 160+ entities takes <1ms per frame with `ctx.imageSmoothingEnabled = false`.
 */

export const ZOO_SPRITE_WIDTH = 20;
export const ZOO_SPRITE_HEIGHT = 28;
export const ZOO_SPRITE_CENTER_COL = 10;
export const ZOO_SPRITE_FOOT_ROW = 25;

export type ZookeeperPose = 'bucket' | 'keys' | 'wave';

export type ZooAnimalKind =
  | 'giraffe'
  | 'lion'
  | 'elephant'
  | 'zebra'
  | 'panda'
  | 'tiger'
  | 'penguin'
  | 'polar_bear'
  | 'flamingo'
  | 'tortoise'
  | 'monkey'
  | 'macaw'
  | 'seal'
  | 'hippo';

export type ZooDecoyKind =
  | 'decoy_safari_tourist'
  | 'decoy_park_botanist'
  | 'decoy_junior_scout'
  | 'decoy_snack_vendor';

export type ZooVisitorKind =
  | 'kid_balloon'
  | 'visitor_map'
  | 'photographer'
  | 'school_kid_yellow'
  | 'parent_backpack'
  | 'visitor_sunglasses'
  | 'ice_cream_guest'
  | 'sketch_artist';

export type ZooCrowdVariant = ZooDecoyKind | ZooVisitorKind;

export type ZooPropKind =
  | 'acacia_tree'
  | 'bamboo_clump'
  | 'palm_tree'
  | 'ice_arch'
  | 'kopje_rock'
  | 'habitat_sign'
  | 'wooden_fence'
  | 'feeding_trough';

export const ALL_ZOOKEEPER_POSES: readonly ZookeeperPose[] = [
  'bucket',
  'keys',
  'wave',
] as const;

export const ALL_ZOO_ANIMALS: readonly ZooAnimalKind[] = [
  'giraffe',
  'lion',
  'elephant',
  'zebra',
  'panda',
  'tiger',
  'penguin',
  'polar_bear',
  'flamingo',
  'tortoise',
  'monkey',
  'macaw',
  'seal',
  'hippo',
] as const;

export const ALL_ZOO_DECOYS: readonly ZooDecoyKind[] = [
  'decoy_safari_tourist',
  'decoy_park_botanist',
  'decoy_junior_scout',
  'decoy_snack_vendor',
] as const;

export const ALL_ZOO_VISITORS: readonly ZooVisitorKind[] = [
  'kid_balloon',
  'visitor_map',
  'photographer',
  'school_kid_yellow',
  'parent_backpack',
  'visitor_sunglasses',
  'ice_cream_guest',
  'sketch_artist',
] as const;

export const ALL_ZOO_CROWD_VARIANTS: readonly ZooCrowdVariant[] = [
  ...ALL_ZOO_DECOYS,
  ...ALL_ZOO_VISITORS,
] as const;

export const ALL_ZOO_PROPS: readonly ZooPropKind[] = [
  'acacia_tree',
  'bamboo_clump',
  'palm_tree',
  'ice_arch',
  'kopje_rock',
  'habitat_sign',
  'wooden_fence',
  'feeding_trough',
] as const;

export interface SpriteDefinition {
  readonly width: number;
  readonly height: number;
  readonly anchorCol: number;
  readonly anchorRow: number;
  readonly rows: readonly string[];
  readonly palette: Readonly<Record<string, string>>;
}

export interface ResolvedSpriteMatrix {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly anchorCol: number;
  readonly anchorRow: number;
  readonly rows: readonly string[];
  readonly palette: Readonly<Record<string, string>>;
  readonly pixels: readonly (readonly (string | null)[])[];
}

export interface ZookeeperRenderOptions {
  /** Screen pixels per sprite pixel (default: 2 -> 40x56 box). */
  pixelScale?: number;
  /** Zookeeper pose variant (default: 'bucket'). */
  pose?: ZookeeperPose;
  /** Horizontal facing direction: 1 (default) or -1 (mirrored). */
  facing?: -1 | 1;
}

export interface ZooCrowdPaletteOverrides {
  /** Optional primary garment hex (`T` base, auto-derives `t` highlight & `u` shadow). */
  topColor?: string;
  /** Optional inner shirt / secondary accent hex (`I` base). */
  innerColor?: string;
  /** Optional trousers / shorts hex (`P` base, auto-derives `p` shadow). */
  pantsColor?: string;
  /** Optional skin base hex (`K` base, auto-derives `k` mid & `d` shadow). */
  skinColor?: string;
  /** Optional hair base hex (`H` base, auto-derives `h` highlight). */
  hairColor?: string;
  /** Optional cap / balloon / accessory hex (`A` base, auto-derives `a` highlight). */
  accentColor?: string;
}

export interface ZooCrowdSpriteOptions extends ZooCrowdPaletteOverrides {
  /** Screen pixels per sprite pixel (default: 2). */
  pixelScale?: number;
  /** Horizontal facing direction: 1 (default) or -1 (mirrored). */
  facing?: -1 | 1;
}

export interface ZooAnimalRenderOptions {
  /** Screen pixels per sprite pixel (default: 2). */
  pixelScale?: number;
  /** Horizontal facing direction: 1 (default) or -1 (mirrored). */
  facing?: -1 | 1;
}

export interface ZooPropRenderOptions {
  /** Screen pixels per sprite pixel (default: 2). */
  pixelScale?: number;
  /** Horizontal mirror flag: 1 (default) or -1. */
  facing?: -1 | 1;
}

// ---------------------------------------------------------------------------
// Shared Base Palette Tokens
// ---------------------------------------------------------------------------

const COMMON_OUTLINE_AND_SHADOW: Readonly<Record<string, string>> = {
  O: '#111827', // Crisp 1px dark-slate outer contour
  z: 'rgba(15, 23, 42, 0.22)', // Core ground contact shadow
  Z: 'rgba(15, 23, 42, 0.10)', // Soft outer shadow ellipse feather
};

/**
 * Hero Zookeeper palette — crystal-clear unmistakable visual traits:
 * - Wide-brim tan/khaki pith safari hat (#EDE0C4 crown sheen, #D4B483 tan base, #B38E59 shade)
 * - Dark forest-green hatband (#14532D / #166534) with brass ranger badge (#FACC15)
 * - Forest-green utility vest (#166534 base, #15803D shoulder highlight, #14532D pocket fold)
 * - Light khaki short-sleeve collared shirt (#EFE3C8 / #DFCCA4) & khaki cargo shorts (#C5A878)
 * - Shiny silver metal feeding bucket (#E2E8F0 rim, #94A3B8 body, #64748B shade) + bright orange carrot (#F97316) & green top (#22C55E)
 * - Gold brass key ring (#FACC15 / #EAB308) & sturdy brown boots (#78350F / #451A03)
 */
export const ZOOKEEPER_PALETTE: Readonly<Record<string, string>> = {
  ...COMMON_OUTLINE_AND_SHADOW,
  H: '#D4B483', // Tan/khaki safari pith hat base
  h: '#EDE0C4', // Sunlit pith crown highlight
  s: '#B38E59', // Safari hat brim shadow
  G: '#14532D', // Deep forest-green hatband
  g: '#166534', // Forest-green hatband midtone
  Y: '#FACC15', // Gold brass ranger emblem & key ring
  y: '#EAB308', // Brass key shaft / utility snap
  J: '#5C3A21', // Chestnut hair sideburn peek under hat
  K: '#E5B284', // Warm sun-kissed skin light/base
  k: '#CC9668', // Skin mid-shading
  d: '#AD784D', // Nose & neck warm shadow
  E: '#18181B', // Friendly dark pupil
  W: '#F8FAFC', // Eye sclera & friendly smile
  C: '#EFE3C8', // Light khaki short-sleeve collared shirt highlight
  c: '#DFCCA4', // Light khaki collared shirt base
  V: '#166534', // Forest-green utility vest base
  v: '#15803D', // Forest-green vest shoulder highlight
  f: '#052E16', // Deep forest-green pocket seam
  P: '#C5A878', // Khaki cargo shorts base
  p: '#A38656', // Cargo pocket fold
  B: '#78350F', // Sturdy brown leather hiking boots
  b: '#451A03', // Dark lug boot soles
  M: '#94A3B8', // Galvanized silver feeding bucket body
  m: '#E2E8F0', // Shiny silver bucket rim & specular highlight
  u: '#64748B', // Silver bucket shadow
  R: '#F97316', // Vivid orange carrot/fish in feeding bucket
  r: '#FB923C', // Bright orange carrot highlight
  L: '#22C55E', // Fresh green carrot leafy stem
};

// ---------------------------------------------------------------------------
// 1. Hero Zookeeper Pixel Sprites (20x28, 3 Poses: 'bucket' | 'keys' | 'wave')
// ---------------------------------------------------------------------------

const ZOOKEEPER_HEAD_ROWS_0_TO_11: readonly string[] = [
  '....................', // 00: headroom
  '......OOOOOOOO......', // 01: pith safari dome top contour
  '....OOhhhhhhHHHO....', // 02: sunlit wide-dome tan pith crown
  '...OOhhhhHHHHHHsO...', // 03: full safari pith crown volume
  '...OOGGGgYYgGGGGO...', // 04: unmistakable dark forest-green hatband + brass pin
  '.OOhhhhhHHHHHHHssOO.', // 05: wide 18px tan/khaki safari hat brim!
  '...OOJKKKKKKKKJOO...', // 06: sideburns + warm forehead under brim
  '...OKKWEKKKKWEKkO...', // 07: friendly eyes + sclera sparkle
  '...OkKKEKKdKKEKkO...', // 08: dark pupils + sculpted nose bridge
  '....OkKKKKdKKKKO....', // 09: warm cheeks + nose tip
  '....OKKKWWWWKKkO....', // 10: cheerful ranger smile
  '.....OOKKKKKKOO.....', // 11: chin contour
];

const ZOOKEEPER_LOWER_BODY_ROWS_20_TO_27: readonly string[] = [
  '....OOPPPppPPPOO....', // 20: khaki cargo shorts waist
  '....OPPPpOOpPPPO....', // 21: cargo shorts with side pockets
  '....OPPO....OPPO....', // 22: cargo shorts hem
  '....OKkO....OKkO....', // 23: knees & calves
  '....OBBO....OBBO....', // 24: sturdy brown leather boots
  '..zzObbOzzzzObbOzz..', // 25: dark lug boot soles (ZOO_SPRITE_FOOT_ROW = 25)
  '..ZZzzzzzzzzzzzzZZ..', // 26: ground contact shadow core
  '....ZZZZZZZZZZZZ....', // 27: soft outer shadow feather
];

const ZOOKEEPER_POSE_ROWS: Readonly<Record<ZookeeperPose, readonly string[]>> = {
  bucket: [
    ...ZOOKEEPER_HEAD_ROWS_0_TO_11,
    '.....OOCcddcCOO..OO.', // 12: light khaki shirt collar + carrot leafy tip contour
    '...OOvvVCCcCVvvOOLLO', // 13: forest-green vest shoulders + khaki shirt + carrot greens
    '..OCCvVVfCcCfVVCOrRO', // 14: light khaki short sleeves + green vest + orange carrot!
    '..OCCVVYfCcCfVVKOrRO', // 15: brass vest snap + hand holding bucket bail + orange carrot
    '..OKkVVVfCcCfVVOmmmO', // 16: shiny silver metal bucket rim (#E2E8F0)
    '..OKkVfVfCcCfVVOmMMO', // 17: vest cargo pockets + shiny silver bucket body
    '...OOVVVVCCCVVVOmMuO', // 18: green vest over khaki shirt + silver bucket shading
    '....OOVVVccVVVOOuuuO', // 19: vest hem + silver bucket steel base (fits 60x60 badge!)
    ...ZOOKEEPER_LOWER_BODY_ROWS_20_TO_27,
  ],
  keys: [
    ...ZOOKEEPER_HEAD_ROWS_0_TO_11,
    '.....OOCcddcCOO.OOO.', // 12: khaki shirt collar + raised key ring top contour
    '...OOvvVCCcCVvvOYYYO', // 13: forest-green vest + gleaming gold brass key ring!
    '..OCCvVVfCcCfVVOYOYO', // 14: khaki short sleeve + hollow gold brass ring
    '..OCCVVYfCcCfVVKOKkO', // 15: hand holding brass ring
    '..OKkVVVfCcCfVVOOyOO', // 16: hanging gold enclosure master key shaft
    '..OKkVfVfCcCfVVO.yyO', // 17: brass key teeth
    '...OOVVVVCCCVVVO.OO.', // 18: green utility vest + key bottom contour
    '....OOVVVccVVVOO....', // 19: vest hem over khaki collared shirt
    ...ZOOKEEPER_LOWER_BODY_ROWS_20_TO_27,
  ],
  wave: [
    ...ZOOKEEPER_HEAD_ROWS_0_TO_11,
    '.....OOCcddcCOO..OKO', // 12: khaki collar + friendly waving fingertips
    '...OOvvVCCcCVvvOOKKO', // 13: green vest shoulders + open waving palm
    '..OCCvVVfCcCfVVCOKkO', // 14: khaki short sleeves + raised wrist
    '..OCCVVYfCcCfVVCCCO.', // 15: connected waving short-sleeve arm
    '..OKkVVVfCcCfVVOO...', // 16: forest-green utility vest over light khaki shirt
    '..OKkVfVfCcCfVVO....', // 17: utility vest cargo pockets
    '...OOVVVVCCCVVVO....', // 18: green vest panels + center khaki placket
    '....OOVVVccVVVOO....', // 19: vest hem
    ...ZOOKEEPER_LOWER_BODY_ROWS_20_TO_27,
  ],
};

// ---------------------------------------------------------------------------
// 2. 4 Lookalike Decoys + 8 Zoo Visitor Archetypes (20x28 Uniform Scale)
// ---------------------------------------------------------------------------

function makeCrowdPalette(spec: {
  H: string;
  h: string;
  K: string;
  k: string;
  d: string;
  T: string;
  t: string;
  u: string;
  I: string;
  i?: string;
  P: string;
  p: string;
  A: string;
  a?: string;
  G?: string;
  L?: string;
  B?: string;
  b?: string;
  S?: string;
}): Readonly<Record<string, string>> {
  return {
    ...COMMON_OUTLINE_AND_SHADOW,
    E: '#18181B',
    W: '#F8FAFC',
    w: '#CBD5E1',
    G: spec.G ?? '#1E293B',
    L: spec.L ?? '#38BDF8',
    H: spec.H,
    h: spec.h,
    K: spec.K,
    k: spec.k,
    d: spec.d,
    T: spec.T,
    t: spec.t,
    u: spec.u,
    I: spec.I,
    i: spec.i ?? '#CBD5E1',
    P: spec.P,
    p: spec.p,
    A: spec.A,
    a: spec.a ?? spec.A,
    ...(spec.B ? { B: spec.B } : {}),
    ...(spec.b ? { b: spec.b } : {}),
    ...(spec.S ? { S: spec.S } : {}),
  };
}

const CROWD_SPRITE_DEFINITIONS: Readonly<Record<ZooCrowdVariant, SpriteDefinition>> = {
  // ---- DECOY 1: Wide tan straw hat, but BRIGHT CORAL-RED FLORAL SHIRT & black camera (NO green vest, NO bucket!)
  decoy_safari_tourist: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#DEC196', // Straw sun hat tan
      h: '#F5E6CA', // Sunlit straw crown
      S: '#C4A270', // Brim shade
      K: '#F3C6A5',
      k: '#DDA883',
      d: '#BE8964',
      T: '#E11D48', // Bright coral-red Hawaiian shirt!
      t: '#FB7185', // Coral highlight
      u: '#9F1239', // Crimson fold
      I: '#FDE047', // Yellow hibiscus floral print pixels!
      i: '#FFFFFF', // White floral petals
      P: '#2563EB', // Blue denim vacation shorts
      p: '#1D4ED8',
      A: '#E11D48', // Red hat ribbon (NOT green!)
      G: '#0F172A', // Black DSLR camera body on chest
      L: '#38BDF8', // Cyan camera lens glint
      B: '#D97706', // Tan tourist sandals
    }),
    rows: [
      '....................',
      '......OOOOOOOO......',
      '....OOhhhhhhHHHO....',
      '...OOhhhhHHHHHHHO...',
      '...OOAAAAAAAAAAAO...', // Coral-red hat ribbon (NO green band!)
      '.OOhhhhhHHHHHHHSSOO.', // Wide straw hat brim
      '...OOKKKKKKKKKKkO...',
      '...OKKWEKKKKWEKkO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '.....OOTtddtTOO.....',
      '...OOtTTiTTITttOO...', // Bright coral-red floral Hawaiian shirt!
      '..OTtTTGOOOOGTTTtO..', // Camera strap + black camera top
      '..OTTITOGLLGOTTITO..', // Black tourist camera w/ cyan lens!
      '..OKkTTOGGGGOTTTKkO.',
      '..OKkTTiTTTTITTTKkO.', // Hibiscus flower pattern, NO green vest, NO bucket!
      '...OOTTTITTTiTTTO...',
      '....OOTTTuuTTTTO....',
      '....OOPPPppPPPOO....', // Blue denim shorts
      '....OPPO....OPPO....',
      '....OKkO....OKkO....',
      '....OKkO....OKkO....',
      '....OBBO....OBBO....',
      '..zzOWWOzzzzOWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- DECOY 2: GREEN BASEBALL CAP + dark olive apron + BLUE WATERING CAN (NO wide-brim safari hat, NO khaki shirt!)
  decoy_park_botanist: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#3B2314', // Dark brown hair
      h: '#6B442A',
      K: '#D89E72',
      k: '#BC8257',
      d: '#9B653E',
      T: '#3F6212', // Dark olive botanist bib apron
      t: '#4D7C0F',
      u: '#365314',
      I: '#BAE6FD', // Light sky-blue tee sleeves (NOT khaki!)
      i: '#7DD3FC',
      P: '#334155', // Dark slate work pants
      p: '#1E293B',
      A: '#2563EB', // Bright blue watering can!
      a: '#60A5FA', // Watering can highlight & spout
      B: '#16A34A', // Green baseball cap dome (narrow, NOT wide-brim tan hat!)
      b: '#4ADE80', // Cap crown highlight
    }),
    rows: [
      '....................',
      '.....OOOOOOOOOO.....',
      '....OBBbbbbbbBBO....', // Narrow green baseball cap dome
      '...OBBBBBBBBBBBBOO..',
      '...OBBBBBBBBBBBBbbO.', // One-sided baseball cap visor (NOT wide safari hat!)
      '...OHHKKKKKKKKHOO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '.....OOIIddIIOO.....', // Sky-blue crew tee neck
      '...OOIITTTTTTIIOO...', // Sky-blue sleeves + olive apron straps
      '..OIIITtTTTTtTIIOO..',
      '..OIIITTuTTuTTKOaaO.', // Hand holding blue watering can handle + spout!
      '..OKkTTTuuuuTTOaAAaO', // Blue watering can body + spout rose
      '..OKkTTTTTTTTTOAAAO.',
      '...OOTTTTTTTTTTOOO..',
      '....OOTTTuuTTTTO....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OGPPO..OPPGO....',
      '..zzOGGGOzzOGGGOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- DECOY 3: Royal-blue cap + BRIGHT ORANGE NECKERCHIEF + blue tee + backpack (NO safari hat, NO green vest, NO bucket!)
  decoy_junior_scout: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#451A03',
      h: '#78350F',
      K: '#F1C29B',
      k: '#D9A47C',
      d: '#B9855E',
      T: '#3B82F6', // Bright sky-blue scout tee
      t: '#60A5FA',
      u: '#1D4ED8', // Royal-blue cap & tee shade
      I: '#F97316', // Vivid orange scout neckerchief!
      i: '#FB923C',
      P: '#1E3A8A', // Navy scout shorts
      p: '#172554',
      A: '#92400E', // Brown canvas backpack & straps
      a: '#B45309',
    }),
    rows: [
      '....................',
      '....................',
      '.....OOOOOOOOOO.....', // Slightly shorter youth stature
      '....OuuuuuuuuuuO....', // Royal-blue scout cap
      '...OuuuuuuuuuuuuOO..',
      '...OHHKKKKKKKKHOO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '....OOIiIIIIiIOO....', // Bright orange scout neckerchief!
      '..OOaATiIIIIiTAaOO..', // Backpack peek + straps + orange neckerchief triangle
      '.OaATTTtIIIIttTTTaO.',
      '.OaATTATTTTTTATTTaO.', // Brown backpack straps over blue tee
      '..OOKkATTTTTTAKkOO..',
      '...OOKkTTTTTTKkOO...',
      '....OOTTTTTTTTO.....',
      '....OOTTTuuTTTO.....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OKkO..OKkO.....',
      '.....OKkO..OKkO.....',
      '....OuPPO..OPPuO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- DECOY 4: RED-AND-WHITE STRIPED CAP + white apron + YELLOW SNACK TRAY (NO safari hat, NO green vest!)
  decoy_snack_vendor: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#27272A',
      h: '#52525B',
      K: '#C68652',
      k: '#B0703E',
      d: '#9A5D30',
      T: '#F8FAFC', // Crisp white vendor apron
      t: '#FFFFFF',
      u: '#CBD5E1', // Apron fold shading
      I: '#EF4444', // Red vendor polo & cap stripes!
      i: '#DC2626',
      P: '#334155',
      p: '#1E293B',
      A: '#FACC15', // Bright yellow snack tray!
      a: '#FEF08A', // Buttered popcorn cups on tray!
    }),
    rows: [
      '....................',
      '.....OOOOOOOOOO.....',
      '....OIWWIIWWIIWO....', // Red-and-white striped vendor cap!
      '...OIIWWIIWWIIWWO...',
      '...OIIIIIIIIIIIIO...', // Red cap band
      '...OHHKKKKKKKKHHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '.....OOIIddIIOO.....',
      '...OOIIITTTTIIIOO...', // Red polo sleeves + crisp white apron bib
      '..OIIITtTTTTtTOOOOO.',
      '..OIIITTTTTTTTOaIaaO', // Popcorn cups on snack tray!
      '..OKkTTuuuuTTTOAAAAO', // Bright yellow vendor snack tray!
      '..OKkTTTTTTTTTOOOOO.',
      '...OOTTTTTTTTTTO....',
      '....OOTTTuuTTTTO....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OIPPO..OPPIO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 1: Kid holding floating balloon on string (`kid_balloon`)
  kid_balloon: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#5C3A21',
      h: '#8B5A2B',
      K: '#F5CBA7',
      k: '#E0AC82',
      d: '#C68B63',
      T: '#EC4899', // Cheerful pink/berry tee (overridable via topColor)
      t: '#F472B6',
      u: '#DB2777',
      I: '#FEF08A', // Stripe on shirt
      P: '#2563EB', // Denim overalls/shorts
      p: '#1D4ED8',
      A: '#EF4444', // Bright floating zoo balloon (overridable via accentColor)
      a: '#FCA5A5', // Balloon specular shine
    }),
    rows: [
      '..............OOOO..', // Floating balloon crown!
      '.............OaaAAO.',
      '.............OaAAAO.',
      '.....OOOOOOOOOAAAAO.',
      '....OHHhhHHHHHOAAO..',
      '...OHHHHHHHHHHHOO...',
      '...OHHKKKKKKKKHOw...', // Balloon string descending to hand
      '...OHKWEKKKKWEKHOw..',
      '...OkKKEKKdKKEKkOw..',
      '....OkKKKKdKKKKO.w..',
      '....OKKKWWWWKKkO.w..',
      '.....OOKKKKKKOO..OKO',
      '......OOTddTOO..OKKO', // Kid's hand holding balloon string
      '....OOtTTTTTTtO.OTTO',
      '...OtTTTIIIITTTtTTO.',
      '...OKkTTIIIITTTTO...',
      '...OKkTTTTTTTTTO....',
      '....OOTTTTTTTTO.....',
      '....OOTTTuuTTTO.....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OKkO..OKkO.....',
      '.....OKkO..OKkO.....',
      '....OTPPO..OPPTO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 2: Visitor reading open folded zoo map (`visitor_map`)
  visitor_map: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#1E293B',
      h: '#475569',
      K: '#D69A6E',
      k: '#BA7E52',
      d: '#9C633A',
      T: '#0284C7', // Ocean-blue polo
      t: '#38BDF8',
      u: '#0369A1',
      I: '#FEF9C3', // Unfolded paper zoo map
      i: '#86EFAC', // Green park zones printed on map!
      P: '#475569',
      p: '#334155',
      A: '#F59E0B', // Map trail accent
    }),
    rows: [
      '....................',
      '.....OOOOOOOOOO.....',
      '....OHHhhHHHHHHO....',
      '...OHHHHHHHHHHHHO...',
      '...OHHKKKKKKKKHHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '......OOTddTOO......',
      '....OOtTTTTTTtOO....',
      '...OtTOOOOOOOOOOtO..', // Top edge of unfolded 3-panel zoo map!
      '..OTuTOIIiIIAiIIOTuO', // Green & amber habitat blocks on paper map
      '..OKkTOIiIIIIiiIOKkO', // Hands holding map open on both sides
      '..OKkTOIIiIIAIIIOTuO',
      '...OOTOOOOOOOOOOOTO.',
      '....OOTTTuuTTTTO....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OOPPO..OPPOO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 3: Wildlife Photographer with telephoto camera & backwards cap (`photographer`)
  photographer: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#451A03',
      h: '#78350F',
      K: '#E8B896',
      k: '#D29B74',
      d: '#B67D56',
      T: '#6366F1', // Indigo jacket
      t: '#818CF8',
      u: '#4338CA',
      I: '#F1F5F9',
      P: '#3F3F46',
      p: '#27272A',
      A: '#7C3AED', // Violet backwards cap
      a: '#A78BFA',
      G: '#0F172A', // DSLR camera body
      L: '#38BDF8', // Cyan telephoto glass glint
    }),
    rows: [
      '....................',
      '.....OOOOOOOOOO.....',
      '....OAAaaaaaaAAO....', // Backwards cap dome
      '...OAAAAAAAAAAAAOO..', // Backwards strap & visor sticking right
      '...OAAKKKKKKKKAAaaO.',
      '...OHKKKKKKKKKKHOO..',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '......OOTddTOO......',
      '....OOtTOOOOOOtO....',
      '...OIIITOGGGGOIIO...', // DSLR camera held at chest
      '...OIIITOGLLGOIIO...', // Telephoto cyan lens
      '...OKkTTOGGGGOKkO...',
      '....OOTTTIIITTTO....',
      '....OOTTTTTTTTTO....',
      '....OOTTTuuTTTTO....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OGPPO..OPPGO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 4: School field-trip kid in matching yellow cap & tee (`school_kid_yellow`)
  school_kid_yellow: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#18181B',
      h: '#3F3F46',
      K: '#8D5524',
      k: '#6E4228',
      d: '#4E2E1A',
      T: '#EAB308', // Marigold school trip tee
      t: '#FACC15',
      u: '#CA8A04',
      I: '#FFFFFF', // Name tag sticker on chest
      P: '#1E3A8A',
      p: '#172554',
      A: '#FACC15', // Matching school safety dome cap
      a: '#FEF08A',
    }),
    rows: [
      '....................',
      '....................',
      '.....OOOOOOOOOO.....',
      '....OAAaaaaaaAAO....', // Rounded school field-trip cap
      '...OAAAAAAAAAAAAO...',
      '...OHHKKKKKKKKHHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '......OOTddTOO......',
      '....OOtTTTTTTtOO....',
      '...OtTTTTIIITTTtO...', // White school field-trip name badge
      '...OKkTTTIIITTKkO...',
      '...OKkTTTTTTTTKkO...',
      '....OOTTTTTTTTO.....',
      '....OOTTTuuTTTO.....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OKkO..OKkO.....',
      '.....OKkO..OKkO.....',
      '.....OWWO..OWWO.....',
      '....OTPPO..OPPTO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 5: Parent carrying daypack & water bottle (`parent_backpack`)
  parent_backpack: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#7C2D12',
      h: '#C2410C',
      K: '#F5D0B5',
      k: '#E2B494',
      d: '#C69472',
      T: '#8B5CF6', // Soft violet zip pullover
      t: '#A78BFA',
      u: '#6D28D9',
      I: '#F8FAFC',
      P: '#334155',
      p: '#1E293B',
      A: '#F43F5E', // Coral daypack straps & reusable bottle
      a: '#FDA4AF',
    }),
    rows: [
      '.......OOOOOO.......', // Ponytail bun crown
      '......OHHhhHHO......',
      '.....OOOOOOOOOO.....',
      '....OHHHHHHHHHHO....',
      '...OHHKKKKKKKKHHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '.....OOATddTAOO.....',
      '..OOaAATTIITTAaaOO..', // Daypack shoulders + straps
      '.OaAATTATTTTTATTOwO.',
      '.OaATTATTTTTTATTKaaO', // Reusable water bottle in hand
      '..OOKkATTTTTTTKOOAAO',
      '...OOKkTTTTTTTO.OOOO',
      '....OOTTTTTTTTO.....',
      '....OOTTTuuTTTO.....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OAPPO..OPPAO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 6: Stylish Zoo Visitor in dark aviator sunglasses (`visitor_sunglasses`)
  visitor_sunglasses: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#1C1917',
      h: '#44403C',
      K: '#C68652',
      k: '#B0703E',
      d: '#9A5D30',
      T: '#06B6D4', // Bright turquoise summer shirt
      t: '#22D3EE',
      u: '#0891B2',
      I: '#F8FAFC', // Open white undershirt
      P: '#475569',
      p: '#334155',
      A: '#F59E0B', // Iced drink cup
      a: '#FEF3C7',
      G: '#0F172A', // Cool dark sunglasses
      L: '#E0F2FE', // Sunglasses glint
    }),
    rows: [
      '....................',
      '....OOOOOOOOOOOO....',
      '...OHhHHHHHHHHhHO...',
      '..OHHHHHHHHHHHHHHO..',
      '...OHHKKKKKKKKHHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHGGGGKKGGGGHO...', // Dark sunglasses top bar
      '...OHGLGGGGGLGGHO...', // Specular glints on dark shades
      '...OkGGGGkdGGGGkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '......OOTddTOO...w..', // Straw
      '....OOtTTIITTtO.OOO.',
      '...OtTTTuIIuTTtOaaaO', // Iced lemonade cup lid
      '...OKkTTuIIuTTKOAAAO',
      '...OKkTTuIIuTTTOAAAO',
      '....OOTTTIIITTTOOOO.',
      '....OOTTTTTTTTTO....',
      '....OOTTTuuTTTTO....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OTPPO..OPPTO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 7: Guest enjoying a double-scoop waffle cone (`ice_cream_guest`)
  ice_cream_guest: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#92400E',
      h: '#D97706',
      K: '#F3C6A5',
      k: '#DDA883',
      d: '#BE8964',
      T: '#F97316', // Warm tangerine summer top
      t: '#FB923C',
      u: '#EA580C',
      I: '#FDF2F8', // Strawberry/vanilla top scoop
      P: '#1E40AF',
      p: '#1E3A8A',
      A: '#F472B6', // Pink ice cream scoop
      a: '#D97706', // Waffle cone!
    }),
    rows: [
      '....................',
      '.....OOOOOOOOOO.....',
      '....OHHhhHHHHHHO....',
      '...OHHhHHHHHHHHHO...',
      '..OHHHKKKKKKKKHHHO..',
      '..OHHKKKKKKKKKKHHO..',
      '..OHHKKKKKKKKKKHHO..',
      '..OHHKWEKKKKWEKHHO..',
      '..OHHKKEKKdKKEKHHO..',
      '...OHkKKKKdKKKKHO...',
      '....OKKKWWWWKKkO.OO.',
      '.....OOKKKKKKOO.OIIO', // Vanilla top scoop!
      '......OOTddTOO..OAAO', // Strawberry pink scoop!
      '....OOtTTTTTTtO.OaaO', // Crispy waffle cone!
      '...OtTTTTTTTTTtOKkO.', // Hand holding ice cream cone
      '...OKkTTTTTTTTTTTTO.',
      '...OKkTTTTTTTTTTO...',
      '....OOTTTTTTTTTTO...',
      '....OOTTTTTTTTTO....',
      '....OOTTTuuTTTTO....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OWPPO..OPPWO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // ---- VISITOR 8: Zoo Sketch Artist in beret holding sketchbook & pencil (`sketch_artist`)
  sketch_artist: {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    palette: makeCrowdPalette({
      H: '#27272A',
      h: '#52525B',
      K: '#E5B284',
      k: '#CC9668',
      d: '#AD784D',
      T: '#3B82F6', // Cornflower artist smock
      t: '#60A5FA',
      u: '#2563EB',
      I: '#FEF3C7', // Cream spiral sketchbook pad
      i: '#D97706', // Cardboard backing
      P: '#374151',
      p: '#1F2937',
      A: '#BE185D', // Raspberry artist beret
      a: '#F472B6',
    }),
    rows: [
      '........OOOO........', // Artist beret stem!
      '....OOOOAAAAOOOO....',
      '...OAAaaAAAAAAAAO...', // Slanted raspberry beret
      '...OAAAAAAAAAAAAO...',
      '...OHHKKKKKKKKHHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKKKKKKKKKKHO...',
      '...OHKWEKKKKWEKHO...',
      '...OkKKEKKdKKEKkO...',
      '....OkKKKKdKKKKO....',
      '....OKKKWWWWKKkO....',
      '.....OOKKKKKKOO.....',
      '......OOTddTOO......',
      '....OOtTTTTTTtOO.OO.',
      '...OtTTOOOOOOOTtOiOO', // Pencil tip + spiral sketchbook top
      '...OTuTOIIiIIIOTOKkO', // Sketching animal on pad
      '...OTuTOIIIIIIOTuOO.',
      '...OKkTOiiiiiiOTuO..',
      '....OOTOOOOOOOOOO...',
      '....OOTTTuuTTTTO....',
      '.....OPPPppPPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '.....OPPO..OPPO.....',
      '....OOPPO..OPPOO....',
      '..zzOWWWOzzOWWWOzz..',
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },
};

// ---------------------------------------------------------------------------
// 3. 10 Multi-Shaded Pixel-Art Zoo Animals (22x24 to 28x34 Grids)
// ---------------------------------------------------------------------------

const ZOO_ANIMAL_DEFINITIONS: Readonly<Record<ZooAnimalKind, SpriteDefinition>> = {
  // 1. GIRAFFE (24x34, tall spotted golden neck + ossicones!)
  giraffe: {
    width: 24,
    height: 34,
    anchorCol: 12,
    anchorRow: 31,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      Y: '#FBBF24', // Golden-amber coat base
      y: '#FDE68A', // Sunlit cream neck/muzzle/belly highlight
      g: '#D97706', // Warm ochre shading
      S: '#92400E', // Rich chestnut giraffe spots & ossicone tips
      s: '#78350F', // Deep mahogany hooves, mane & tail tuft
      E: '#18181B', // Expressive dark eye
      W: '#FFFFFF', // Eye glint
    },
    rows: [
      '...............OO.OO....', // 00: twin ossicone knobs!
      '...............OSOSO....', // 01: chestnut ossicone tips
      '..............OOYyYOO...', // 02: crown & ears
      '.............OYYyYYYYO..', // 03: forehead
      '.............OYWEyYYyYO.', // 04: bright eye + cream muzzle
      '..............OYYYYyyYO.', // 05: gentle giraffe snout
      '..............OsYYOOOO..', // 06: chin + upper neck mane
      '..............OsSYO.....', // 07: spotted upper neck
      '.............OOsYYO.....', // 08: long slender neck
      '.............OsYSYO.....', // 09: chestnut spot
      '.............OsYYgO.....', // 10: golden neck
      '............OOsSYyO.....', // 11: neck spot
      '............OsYYYgO.....', // 12: mid neck
      '............OsYSYyO.....', // 13: chestnut spot
      '...........OOsYYYgO.....', // 14: lower neck
      '......OOOOOOsYSYYyO.....', // 15: sloped shoulders + rump contour
      '....OOYYYYYYYSYYYgO.....', // 16: spotted golden back
      '...OYYSSYYYYYYYYYYO.....', // 17: barrel with polygonal chestnut spots
      '..OsYYSSYYSSYYYYYSYO....', // 18: rich multi-spot coat
      '..OsYYYYYYSSYYYYYSYO....', // 19: torso
      '.OOsYYYYYYYYYYYYYYgO....', // 20: tail + golden flank
      '.Os.OOgYYYYyyyyYYgO.....', // 21: cream underbelly
      '.Os..OggggOOOOggggO.....', // 22: upper thighs
      '.OO..OYgO.OYgOOYgO......', // 23: four slender giraffe legs
      '.....OYgO.OYgOOYgO......', // 24: legs
      '.....OYyO.OYgOOYyO......', // 25: knees
      '.....OYgO.OYgOOYgO......', // 26: lower shins
      '.....OYgO.OYgOOYgO......', // 27: ankles
      '.....OYgO.OYgOOYgO......', // 28: fetlocks
      '.....OYgO.OYgOOYgO......', // 29: lower legs
      '.....OssO.OssOOssO......', // 30: dark mahogany hooves
      '...zzOOOOzOOOOzOOOOzz...', // 31: foot anchor row + contact shadow
      '..ZZzzzzzzzzzzzzzzzzZZ..', // 32: ground shadow core
      '....ZZZZZZZZZZZZZZZZ....', // 33: ground shadow feather
    ],
  },

  // 2. LION (26x26, rich amber mane + golden body + tail tuft)
  lion: {
    width: 26,
    height: 26,
    anchorCol: 13,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      M: '#9A3412', // Rich dark-amber mane outer ring
      m: '#C2410C', // Warm copper-amber mane midtone
      r: '#EA580C', // Sunlit fiery mane inner highlight
      Y: '#F59E0B', // Golden savanna lion coat
      y: '#FDE68A', // Cream muzzle, chest & belly
      g: '#D97706', // Muscular flank shading
      E: '#18181B', // Eyes & nose tip
      W: '#FFFFFF', // Eye sparkle
    },
    rows: [
      '..........................',
      '.............OOOOOOOO.....',
      '...........OOMMmmmmmMOO...', // Full majestic lion mane crown
      '..........OMMmmrrrrrmmMO..',
      '.........OMmrrYYYYYYrrmMO.', // Rounded ears tucked in rich mane
      '.........OMmrYYyYYyYYrmMO.',
      '........OMmrYYWEyyWEyYrmMO', // Fierce bright eyes
      '........OMmrYYYYEEYYYYrmMO', // Dark lion nose
      '.........OMmrYYyyyyYYrmMO.', // Cream muzzle cheeks
      '.........OMmmrrYYYYrrmmMO.',
      '..OOO.....OOMMmmrrmmMMOO..', // Tail tuft + lower mane ruff!
      '.OMmMO...OOYYYYmmmmYYYOO..', // Tufted tail tip + golden back
      '.OMmmO..OYYYYYYYYYYYYyYO..',
      '..OOYO.OYYYYYYYYYYYYYyyO..', // Curving tail + proud chest
      '...OYYOOYYYYYYYYgYYYYyyO..',
      '....OOYYYYYYYYYYgYYYYyYO..',
      '.....OYYYYgggYYYYgggYYO...', // Muscular haunches
      '.....OYYggyyyyyyyyggYYO...', // Cream underbelly
      '.....OYgOOYgOOOOOOYgOYgO..', // Four sturdy lion legs
      '.....OYgOOYgO....OYgOYgO..',
      '.....OYgOOYgO....OYgOYgO..',
      '.....OyyOOyyO....OyyOyyO..', // Golden-cream lion paws
      '...zzOOOOOOOOzzzzOOOOOOOOz', // 22: paw base
      '..zZZZZzzzzzzzzzzzzzzzzZZz', // 23: anchor row
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ',
      '....ZZZZZZZZZZZZZZZZZZZZ..',
    ],
  },

  // 3. ELEPHANT (28x28, slate-grey body, curved trunk, large ears, white tusks!)
  elephant: {
    width: 28,
    height: 28,
    anchorCol: 14,
    anchorRow: 25,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      G: '#94A3B8', // Slate-grey elephant hide base
      g: '#CBD5E1', // Sunlit grey crown & back highlight
      d: '#64748B', // Shaded grey ear & flank fold
      u: '#475569', // Deep underbelly & back-leg shade
      P: '#FDA4AF', // Soft warm pink inner ear accent
      W: '#F8FAFC', // Gleaming curved white ivory tusks & toenails!
      E: '#18181B', // Gentle dark eye
    },
    rows: [
      '............................',
      '............................',
      '...........OOOOOOOOOO.......',
      '.........OOggggggggggOO.....', // Domed sunlit elephant head & back
      '.......OOggGGGGGGGGGGggOO...',
      '.....OOgGGGGGOOOOOOGGGGggO..', // Large scalloped ear contour!
      '....OgGGGGGGOPPPddGOGGGGgOO.',
      '...OgGGGGGGGOPPPddGOGGWEGgO.', // Pink inner ear + gentle eye
      '...OgGGGGGGGOPPPddGOGGGGGgO.',
      '..OOgGGGGGGGOPPPddGOGGGGGggO',
      '.OgduGGGGGGGOdddddGOGGGGGgdO', // Tail + big ear lobe + trunk base
      '.Og.OuGGGGGGGGOOOOOGGGGGGGgO',
      '.OO.OduGGGGGGGGGGGGGGGGGWWWO', // Gleaming white ivory tusk!
      '....OduGGGGGGGGGGGGGGGWWOOgO', // Curved ivory tusk tip + trunk!
      '....OduGGGGGGGGGGGGGGGO.OgGO',
      '....OOduGGGGGGGGGGGGdOO.OgGO', // Curving elephant trunk
      '.....OduuuuuGGGGuuuudO..OgOO', // Trunk tip curled cheerfully!
      '.....OOdGGduuuuuudGGdO...OO.',
      '......OdGGdOuGGuOdGGdO......', // Four thick pillar legs
      '......OdGGdOuGGuOdGGdO......',
      '......OdGGdOuGGuOdGGdO......',
      '......OdGGdOuGGuOdGGdO......',
      '......OdWWdOuWWuOdWWdO......', // White elephant toenails!
      '......OOOOOOuWWuOOOOOO......',
      '....zzOOOOOOOOOOOOzzzzzz....',
      '..zzZZZZzzzzzzzzzzzzzzzzzz..', // 25: foot anchor row
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZZZZZZZ....',
    ],
  },

  // 4. ZEBRA (26x26, crisp black-and-white dazzle stripes + upright mane!)
  zebra: {
    width: 26,
    height: 26,
    anchorCol: 13,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      W: '#F8FAFC', // Crisp bright white coat
      w: '#E2E8F0', // Cool silver-white belly shading
      S: '#1E293B', // Bold charcoal-black zebra stripes & hooves
      M: '#0F172A', // Jet-black muzzle, eye & mane tips
      L: '#FFFFFF', // Eye glint
    },
    rows: [
      '..........................',
      '...............OOOOOO.....', // Perky ears & striped mohawk mane!
      '..............OMWSWSMO....',
      '..............OSWWWWWSO...',
      '..............OMWWLWWSO...', // Bright eye + forehead stripes
      '..............OSWWSSWMMO..', // Striped cheeks + dark velvet muzzle!
      '..............OMWSWWMMMO..',
      '.............OOSWWSOOOO...',
      '.............OMSWWSO......', // Striped neck + upright mane
      '............OOMWSWSO......',
      '.....OOOOOOOOOSWWWSO......',
      '...OOWSWWSWWSWSWWWSO......', // Bold black-and-white dazzle stripes!
      '..OSWWSWWSWWSWSWWWWSO.....',
      '.OOSWWSWWSWWSWSWSWWWSO....',
      '.OM.OSWSWWSWWSWWSWWWSO....', // Striped tail + barrel stripes
      '.OM.OSWSWWSWWSWWSWWwO.....',
      '.OO..OwwwwSwwwwSwwwO......', // Shaded white underbelly
      '.....OSWO.OSWO.OSWOSWO....', // Striped zebra legs
      '.....OWSO.OWSO.OWSOWSO....',
      '.....OSWO.OSWO.OSWOSWO....',
      '.....OWwO.OWwO.OWwOWwO....',
      '.....OMMO.OMMO.OMMOMMO....', // Jet-black hooves
      '...zzOOOOzOOOOzOOOOOOOOz..',
      '..zZZZZzzzzzzzzzzzzzzzzZZ.', // 23: foot anchor row
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ',
      '....ZZZZZZZZZZZZZZZZZZZZ..',
    ],
  },

  // 5. PANDA (24x26, black-and-white giant panda sitting & holding green bamboo!)
  panda: {
    width: 24,
    height: 26,
    anchorCol: 12,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      W: '#F8FAFC', // Snowy-white panda head & round belly
      w: '#E2E8F0', // Soft belly & cheek shading
      B: '#18181B', // Rich jet-black ears, eye patches, saddle & limbs
      b: '#3F3F46', // Charcoal fur highlight on black limbs/ears
      G: '#16A34A', // Fresh emerald bamboo stalk
      g: '#4ADE80', // Bright bamboo leaf spray!
      P: '#FDA4AF', // Rosy cheek accent
    },
    rows: [
      '........................',
      '....OOOO......OOOO......', // Iconic round black panda ears!
      '...OBbbBOOOOOOBbbBO.....',
      '...OBBBWWWWWWWWBBBO..OO.',
      '....OOWWWWWWWWWWWOO.OggO', // Bamboo leaves sprouting right!
      '...OOWWWWWWWWWWWWWOOggGO',
      '...OWWBBbWWWWbBBWWWOOGOO', // Black eye patches + bamboo stalk
      '...OWWBWBWWWWBWBWWWO.OGO', // Sparkling white eye glints!
      '...OWWBBBWWWWBBBWWWO.OGO',
      '...OWWPWWBBBBWWPWWWO.OGO', // Cute nose + rosy cheeks
      '....OWWWWWBBWWWWWWOOgGO.',
      '...OOBBBBBWWBBBBBBOOGOO.', // Black shoulder saddle!
      '..OBbBBBBWWWWBBBBbBOGO..',
      '..OBBBBBWWWWWWBBBBBBGO..', // Arms hugging green bamboo stalk!
      '..OBBBBWWWWWWWWBBBbBGO..',
      '..OOBBWWWWWWWWWWBBBBGO..', // Chubby snowy-white panda belly
      '...OWWWWWwwwwWWWWWWOGO..',
      '...OWWWWwwwwwwWWWWWOGO..',
      '..OOBBBwwwwwwwwBBBOO....', // Seated hind legs
      '.OBbbBBBBwwwwBBBBbbBO...',
      '.OBBBBBBOO..OOBBBBBBO...', // Seated panda paws!
      '.OBbBBBO......OBBBbBO...',
      '..OOOOO........OOOOO....',
      '..zzZZZZzzzzzzzzZZZZzz..', // 23: foot anchor row
      '..ZZzzzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZZZ....',
    ],
  },

  // 6. TIGER (28x26, vivid Bengal orange coat, cream cheeks/belly, bold black stripes!)
  tiger: {
    width: 28,
    height: 26,
    anchorCol: 14,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      R: '#F97316', // Vivid Bengal orange coat
      r: '#FB923C', // Sunlit orange dorsal highlight
      d: '#EA580C', // Warm shaded orange haunch
      S: '#18181B', // Bold jet-black tiger stripes & tail rings
      W: '#FFF7ED', // Crisp cream-white ruff, muzzle & belly
      w: '#FED7AA', // Soft cream shading
      E: '#FACC15', // Golden-amber tiger eye glint
      P: '#FB7185', // Pink tiger nose
    },
    rows: [
      '............................',
      '..................OO...OO...', // Tiger ears with white spots!
      '.................OSWO.OWSO..',
      '................OORrSSrRRO..', // Forehead king stripes
      '...............OSRRRRRRRRSO.',
      '...............ORWErSSRWErO.', // Amber tiger eyes
      '...............OWWRRPPRRWWO.', // Pink nose + white cheek ruffs!
      '..OOO..........OWWWSSSSWWWO.',
      '.OSRSO..OOOOOOOOOOWWWWWWWOO.', // Ringed tail tip + neck
      '.OS.OSOORrSRrSRrSRrRRRRRO...', // Bold black dorsal stripes!
      '..OO.OSRRSRrSRrSRrSRRRRRO...',
      '....OORRRSRRRRRSRRRRRSRRO...',
      '....ORRRRRSRRRRRSRRRRRRRO...',
      '....ORRRRRRRRRRRRRRRRRWWO...',
      '.....ORddRRRRRRRRRddRWWWO...',
      '.....OdddWWWWWWWWWdddWWOO...', // Cream-white Bengal underbelly
      '......OdSOdROOOOOOdSOdRO....', // Striped muscular legs
      '......ORROdSO....ORROdSO....',
      '......OdSORRO....OdSORRO....',
      '......ORROdRO....ORROdRO....',
      '......OWWOWWO....OWWOWWO....', // White tiger paws
      '.....zzOOOOOOzzzzOOOOOOzz...',
      '...zzZZZZzzzzzzzzzzzzZZZZzz.',
      '..ZZzzzzzzzzzzzzzzzzzzzzzzZZ', // 23: foot anchor row
      '..ZZzzzzzzzzzzzzzzzzzzzzzzZZ',
      '....ZZZZZZZZZZZZZZZZZZZZZZ..',
    ],
  },

  // 7. PENGUIN (22x24, glossy tuxedo black/white + golden Emperor bib + orange beak/feet!)
  penguin: {
    width: 22,
    height: 24,
    anchorCol: 11,
    anchorRow: 21,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      B: '#0F172A', // Glossy tuxedo blue-black head & back
      b: '#334155', // Slate-blue plumage sheen on crown & flippers
      W: '#F8FAFC', // Crisp snowy-white penguin belly
      w: '#CBD5E1', // Cool ice shadow on lower belly
      Y: '#FACC15', // Warm golden Emperor neck bib
      y: '#FEF08A', // Pale lemon chest gradient
      R: '#F97316', // Bright orange beak & webbed feet!
      L: '#FFFFFF', // Eye sparkle
    },
    rows: [
      '......................',
      '.......OOOOOOOO.......',
      '......OBbbbbbbBO......', // Glossy Emperor penguin head
      '.....OBbBBBBBBbBO.....',
      '.....OBBBLBBBLBBO.....', // Cute sparkling eyes
      '.....OBBBBRRRRBBBO....', // Bright orange penguin beak!
      '.....OBBYYRRRRBBO.....',
      '......OBYYYYYYBO......', // Golden-yellow Emperor bib!
      '.....OOBbyyyyybOO.....',
      '....OBbBBWWWWBBbBO....', // Tuxedo shoulders + snowy belly
      '...OBbBBWWWWWWBBbBO...', // Outstretched cute flippers!
      '..OBbBBWWWWWWWWBBbBO..',
      '..OBBBWWWWWWWWWWBBBO..',
      '..OO.OBWWWWWWWWBO.OO..',
      '.....OBWWWWWWWWBO.....',
      '.....OBWWWWWWWWBO.....',
      '.....OBBwwwwwwBBO.....', // Plump lower tummy
      '......OBBwwwwBBO......',
      '......OOBBBBBBOO......',
      '.....ORROO..OORRO.....', // Bright orange webbed feet!
      '....ORRRRO..ORRRRO....',
      '...zzOOOOzzzzOOOOzz...', // 21: foot anchor row
      '..ZZzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZ....',
    ],
  },

  // 8. POLAR BEAR (28x26, creamy Arctic white fur, cool snow shading, dark nose!)
  polar_bear: {
    width: 28,
    height: 26,
    anchorCol: 14,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      W: '#FFFBEB', // Creamy sunlit Arctic white coat
      w: '#F1F5F9', // Clean snow-white midtone fur
      s: '#CBD5E1', // Cool glacial blue-grey underbelly & leg shadow
      d: '#94A3B8', // Deep Arctic fur shadow
      N: '#0F172A', // Unmistakable jet-black nose & warm dark eye
      L: '#FFFFFF', // Specular glint
    },
    rows: [
      '............................',
      '............................',
      '.................OOO..OOO...', // Rounded polar bear ears!
      '................OWwWOOWwWO..',
      '.......OOOOOOOOOOWWWWWWWWO..', // Powerful shoulder hump + head
      '.....OOWWWWWWWWWWWWWWWWWwWO.',
      '....OWWWWWWWWWWWWWWWWNLWwWO.', // Dark eye with white glint
      '...OWWWWWWWWWWWWWWWWWWWWWNN.', // Elongated snout + jet-black nose!
      '..OWWWWWWWWWWWWWWWWWWWWWWNO.',
      '..OWwWWWWWWWWWWWWWWWWWWWWOO.',
      '.OOWwWWWWWWWWWWWWWWWWwWOO...', // Stubby Arctic tail + thick neck
      '.OWwwWWWWWWWWWWWWWWWWwwO....',
      '..OOwwWWWWWWWWWWWWWWwwwO....',
      '...OwwwwWWWWWWWWWWWwwwwO....',
      '...OsssswwwwwwwwwwwssssO....', // Cool glacial shadow along belly
      '....OssssddddddddddssssO....',
      '....OwwsOdsOOOOOOwwsOdsO....', // Four thick powerful polar bear legs
      '....OwwsOdsO....OwwsOdsO....',
      '....OwwsOdsO....OwwsOdsO....',
      '....OwwsOdsO....OwwsOdsO....',
      '....OWWwOWwO....OWWwOWwO....', // Broad snowshoe paws
      '...zzOOOOOOOzzzzOOOOOOOzz...',
      '..zZZZZzzzzzzzzzzzzzzZZZZz..',
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ..', // 23: foot anchor row
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZZZZZZZ....',
    ],
  },

  // 9. FLAMINGO (22x28, bright coral-pink bird, curved S-neck, slender legs!)
  flamingo: {
    width: 22,
    height: 28,
    anchorCol: 11,
    anchorRow: 25,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      P: '#F43F5E', // Vibrant coral-rose flamingo plumage
      p: '#FB7185', // Bright salmon-pink neck & crown highlight
      d: '#BE123C', // Deep crimson wing feather tips!
      W: '#FFF1F2', // Pale blush-white upper bill base
      B: '#18181B', // Characteristic black-tipped hooked bill & eye
      L: '#FB7185', // Slender coral flamingo legs
    },
    rows: [
      '............OOOOO.....', // 00: crown of graceful S-curved neck
      '...........OppppPO....',
      '..........OpPBWpPPO...', // Eye + pale bill base
      '..........OppPPWBBO...', // Iconic black-tipped hooked flamingo bill!
      '...........OpPOOBBO...',
      '...........OpPO..OO...', // Slender upper S-neck
      '............OpPO......',
      '............OpPO......',
      '............OpPO......',
      '...........OOpPO......',
      '.....OOOOOOppPPO......', // Lower S-curve meeting plump body!
      '...OOppppppPPPPO......',
      '..OppPPPPPPPPPpO......', // Plump coral-pink body
      '.OOpPPPddddPPPpO......', // Deep crimson primary wing feathers
      '.OdddddddddPPPPO......',
      '..OOddddddddddO.......',
      '....OOOOOOOOOO........',
      '.........OLOLO........', // Long slender coral-pink legs!
      '.........OLOLO........',
      '.........OLOLO........',
      '........OOLOLOO.......', // Classic bent flamingo knee!
      '.......OLOO.OLOO......',
      '........OO..OLO.......', // Standing on one slender leg, one tucked!
      '............OLO.......',
      '...........OLLLO......', // Webbed coral foot
      '........zzzOOOOOzzz...', // 25: foot anchor row
      '......ZZzzzzzzzzzzZZ..',
      '........ZZZZZZZZZZ....',
    ],
  },

  // 10. TORTOISE (24x24, high domed scute-patterned olive-brown shell + sage head!)
  tortoise: {
    width: 24,
    height: 24,
    anchorCol: 12,
    anchorRow: 21,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      S: '#78350F', // Rich tortoise-brown shell scute centers
      s: '#451A03', // Deep shell scute grooves
      M: '#65A30D', // Olive-moss shell scute borders
      m: '#A3E635', // Sunlit lime-gold dome highlight
      R: '#D97706', // Warm amber shell marginal rim
      G: '#4D7C0F', // Wrinkled sage-green tortoise skin
      g: '#84CC16', // Sunlit head & leg scales
      E: '#18181B', // Wise dark tortoise eye
      W: '#FFFFFF', // Eye glint
    },
    rows: [
      '........................',
      '........................',
      '........................',
      '........................',
      '.......OOOOOOOOOO.......',
      '.....OOMmSSSSmMMOO......', // High domed tortoise carapace!
      '....OMmSSSSsSSSSmMO.....',
      '...OMSSSSssMssSSSSMO....', // Hexagonal scute pattern
      '..OMsSSsMMMMMMMsSSsMO...',
      '..OMMMMMSSSSSSSMMMMMO...',
      '.OOMsSSsMsSSSsMsSSsMOO..',
      '.ORRRRRRRRRRRRRRRRRRROO.', // Warm amber shell rim + head poking out!
      '.OOOOOOOOOOOOOOOOOOgGgOO',
      '..OOgGGGGGGGGGGGGggWEggO', // Wise friendly tortoise head!
      '...OGgGGOOOOOOGgGgGGGGGO',
      '...OGgGGO....OGgGGOOOOO.',
      '...OGgGGO....OGgGGO.....', // Sturdy elephantine tortoise legs
      '...OGGGGO....OGGGGO.....',
      '...OGmmGO....OGmmGO.....', // Tortoise claws
      '...OOOOOO....OOOOOO.....',
      '..zzZZZZzzzzzzZZZZzz....',
      '.zZZzzzzzzzzzzzzzzZZz...', // 21: foot anchor row
      '..ZZzzzzzzzzzzzzzzZZ....',
      '....ZZZZZZZZZZZZZZ......',
    ],
  },

  // 11. MONKEY (24x24, playful brown/tan jungle monkey with big ears & spiraled curled tail!)
  monkey: {
    width: 24,
    height: 24,
    anchorCol: 12,
    anchorRow: 21,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      B: '#92400E', // Warm chestnut monkey coat
      b: '#B45309', // Sunlit amber-brown fur highlight
      d: '#78350F', // Deep fur shading
      T: '#F5CBA7', // Warm tan-peach face, ears & round tummy
      t: '#FDE68A', // Sunlit cream muzzle & chest highlight
      Y: '#FACC15', // Ripe yellow jungle banana!
      E: '#18181B', // Bright mischievous pupils
      W: '#FFFFFF', // Eye glint
    },
    rows: [
      '........................',
      '.........OOOOOOOO.......',
      '.......OOBbbbbbbBOO.....', // Fluffy chestnut crown tuft
      '.....OOOBBTTbbTTBBOOO...', // Big round monkey ears!
      '....OTTOBTTTBBTTTBOTTO..',
      '....OTTOBTWEBBTWETOTTO..', // Sparkling mischievous eyes
      '..OOOOOOBTTTTTTTTBOOOO..', // Spiraled tail curl top + ear rims!
      '.OBbbBO.OBBttttBBO......', // Curled prehensile tail loop!
      '.OBOOBO..OBttttBO...OO..',
      '.OBbOO...OOBBBBBOO.OYYO.', // Holding ripe yellow banana!
      '..OBO...OBbBttBbBBOYYYO.',
      '..OBO..OBBBttttBBBBOTOO.',
      '...OBO.OBdBttttBBbBBOO..', // Tan tummy + raised arm
      '...OOBOOBdBttttBBdBO....',
      '....OOBBBdBTTTTBBdBO....', // Tail joins lower back!
      '.....OOOOdBBBBBBdOO.....',
      '.......OBdBOOOOBdBO.....', // Playful bent monkey legs
      '.......OBbBO..OBbBO.....',
      '.......OBdBO..OBdBO.....',
      '......OOTTTO..OTTTO.....', // Tan monkey feet
      '.....zzOOOOOzzOOOOOzz...',
      '...zZZzzzzzzzzzzzzzzZZz.', // 21: foot anchor row
      '....ZZzzzzzzzzzzzzzzZZ..',
      '......ZZZZZZZZZZZZZZ....',
    ],
  },

  // 12. MACAW (22x26, vibrant scarlet-red, golden-yellow & cobalt-blue tropical parrot!)
  macaw: {
    width: 22,
    height: 26,
    anchorCol: 11,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      R: '#EF4444', // Brilliant scarlet-red plumage
      r: '#F87171', // Sunlit scarlet crown & breast highlight
      d: '#B91C1C', // Rich crimson wing shadow
      Y: '#FACC15', // Vibrant golden-yellow middle wing band!
      y: '#FEF08A', // Lemon feather highlight
      B: '#2563EB', // Vivid cobalt-blue flight feathers & tail!
      b: '#60A5FA', // Sky-cobalt feather sheen
      W: '#F8FAFC', // Crisp white macaw cheek patch
      K: '#FEF3C7', // Curved ivory upper parrot maxilla
      G: '#1E293B', // Dark lower beak & talons
      E: '#18181B', // Bright macaw eye pupil
      P: '#78350F', // Jungle wooden perch branch
      p: '#92400E',
    },
    rows: [
      '......................',
      '........OOOOOO........',
      '.......OrrrrRRO.......', // Scarlet macaw crown
      '......OrRRRWWWKOO.....', // White cheek + curved ivory beak!
      '......OrRRWGEWKKKO....', // Eye + hooked parrot bill
      '......OORRWWWWGGOO....',
      '......OrRRRRRRGO......',
      '.....OOrRRRRRRRO......', // Proud scarlet chest
      '....OrRRdRRRRRRRO.....',
      '....OrRdYYyRRRRRO.....', // Golden-yellow upper wing covert!
      '....OrRdYYYYRRRRO.....',
      '....OORdYYYYyRRRO.....',
      '.....OBbYYYYdRRO......', // Cobalt-blue wing primaries!
      '.....OBBbYYddRRO......',
      '.....OOBBbbddRO.......',
      '......OOBBbbdOO.......',
      '....OOOOOGGOOGGOOOO...', // Talons gripping jungle wood perch!
      '...OpppppppppppppppO..',
      '...OPPPPPPPPPPPPPPPO..',
      '....OOOOOBBbOOOOOOO...', // Long sweeping cobalt-scarlet tail!
      '........OBBRBO........',
      '.......OOBBRBO........',
      '.......OBBBROO........',
      '.....zzOOOOOOzzzz.....', // 23: foot/base anchor row
      '....ZZzzzzzzzzzzzzZZ..',
      '......ZZZZZZZZZZZZ....',
    ],
  },

  // 13. SEAL (26x24, sleek silver-grey spotted harbor seal with whiskers & raised tail flippers!)
  seal: {
    width: 26,
    height: 24,
    anchorCol: 13,
    anchorRow: 21,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      S: '#94A3B8', // Sleek silver-grey harbor seal coat
      s: '#CBD5E1', // Glossy sunlit dorsal highlight
      w: '#E2E8F0', // Smooth pale silver-cream belly
      d: '#475569', // Charcoal harbor seal spots & flipper shading
      N: '#0F172A', // Big glossy seal eyes & nose
      W: '#F8FAFC', // Eye sparkle & crisp white whiskers!
    },
    rows: [
      '..........................',
      '..........................',
      '..........................',
      '...............OOOOOO.....',
      '.............OOssssssOO...', // Sleek rounded harbor seal head!
      '............OssSSSSSSssO..',
      '............OsSSNWSSNWSO..',
      '............OsSSSSNNSSWW..', // Cute dark nose + whiskers!
      '..OOO.......WWsSSwwwwSWW..', // Raised rear tail flippers + whiskers!
      '.OddSO.....OOssSwwwwwwOO..',
      '.OdddSO...OssSdSSwwwwwO...', // Spotted silver-grey back
      '..OddSSO.OssSSdSSSwwwwO...',
      '..OOdSSSOssSSSdSSSSwwwO...',
      '...OdSSSSsSdSSSSdSSwwwO...', // Harbor seal spots!
      '...OOdSSSSSSdSSSdSSwwOO...',
      '....OOdSSSSSSSSSSSSwOO....',
      '.....OOddSSSSSSSSwwOO.....',
      '......OOdddwwwwwwwdSSO....', // Front flippers resting forward!
      '......OddSOOOOOOOOOddSO...',
      '.....OdddO........OdddO...',
      '....zzOOOOzzzzzzzzOOOOzz..',
      '..zZZzzzzzzzzzzzzzzzzzzZZ.', // 21: foot anchor row
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ',
      '....ZZZZZZZZZZZZZZZZZZZZ..',
    ],
  },

  // 14. HIPPO (28x26, chunky lavender-grey river hippo with rounded snout, perky ears & stubby tusks!)
  hippo: {
    width: 28,
    height: 26,
    anchorCol: 14,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      H: '#8E7FA0', // Warm lavender-grey river hippo hide
      h: '#B8A9C9', // Sunlit lilac-grey back & snout highlight
      d: '#6B5B7B', // Deep plum-slate flank & belly shade
      P: '#F472B6', // Rosy pink inner ears & muzzle blush!
      N: '#31253E', // Nostrils & dark eyes
      W: '#F8FAFC', // Cute stubby white ivory hippo tusks & eye glint!
    },
    rows: [
      '............................',
      '............................',
      '............................',
      '...............OOO...OOO....', // Cute perky little river-hippo ears!
      '..............OHPO..OHPO....',
      '......OOOOOOOOOHhhhhhHHOO...', // Broad rounded back + head
      '....OOhhhhhhhhhHHHHHHHhhO...',
      '...OOhHHHHHHHHHHHHWNhWNhOO..', // Raised hippo eyes peeking above water!
      '..OOhHHHHHHHHHHHHHhhhhhhhOO.',
      '.OOhHHHHHHHHHHHHHhhhhhhhhhHO', // Big bulbous rounded hippo snout!
      '.OdHHHHHHHHHHHHHHhhNhhhNhhHO', // Flared river-hippo nostrils!
      '.OOdHHHHHHHHHHHHHHhPPPPPhhHO', // Rosy muzzle blush
      '..OdHHHHHHHHHHHHHHPPPPPPPPHO',
      '..OdHHHHHHHHHHHHHHOWWPPPWWO.', // Two cute stubby white lower tusks!
      '..OdHHHHHHHHHHHHddOOOOOOOO..',
      '...OddHHHHHHHHddddHHO.......',
      '...OdddHHHHHHddddddHO.......',
      '....OddddddddddddddO........',
      '....OHdOOHdOOOOOHdOHdO......', // Four sturdy stubby hippo legs
      '....OHdOOHdO...OHdOHdO......',
      '....OPHOOPHO...OPHOPHO......', // Pinkish hippo toes
      '...zzOOOOOOOzzzOOOOOOOzz....',
      '..zZZZZzzzzzzzzzzzzzzZZZZz..',
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ..', // 23: foot anchor row
      '..ZZzzzzzzzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZZZZZZZ....',
    ],
  },
};

// ---------------------------------------------------------------------------
// 4. 8 Zoo Habitat Props (`ZooPropKind`, all width >= 20 & height >= 22)
// ---------------------------------------------------------------------------

const ZOO_PROP_DEFINITIONS: Readonly<Record<ZooPropKind, SpriteDefinition>> = {
  // 1. Savanna Umbrella Acacia Tree (`acacia_tree`, 28x30)
  acacia_tree: {
    width: 28,
    height: 30,
    anchorCol: 14,
    anchorRow: 27,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      L: '#84CC16', // Sunlit savanna chartreuse top canopy
      G: '#65A30D', // Warm olive-green acacia foliage
      g: '#4D7C0F', // Mid-canopy shade
      d: '#365314', // Deep under-canopy leaf shadow
      T: '#78350F', // Warm gnarled acacia bark
      t: '#92400E', // Sunlit trunk highlight
      b: '#451A03', // Bark crevice
    },
    rows: [
      '......OOOOOOOOOOOOOOOO......', // Iconic flat-topped African acacia crown!
      '...OOLLLLLLLLLLLLLLLLLLOO...',
      '.OOLLLLGGGGGGGGGGGGGGLLLLOO.',
      'OOLLGGGGGGGGGGGGGGGGGGGGLLOO',
      'OGGGGGGGGGggggggggGGGGGGGGGO',
      'OgggggggggddddddddgggggggggO',
      '.OOddddddddddddddddddddddOO.',
      '...OOOOOOOObTbbTbOOOOOOOO...',
      '....OOOO...ObTtTO..OOOOO....', // Secondary lower acacia foliage pad
      '..OOLLGGGO..ObTbO.OLLGGGOO..',
      '.OGGGGgggO..ObTbOOGGGGgggGO.',
      '..OOddddOO...OTtbOOOddddOO..',
      '....OOOO.....ObTtO..OOOO....', // Forked savanna branches!
      '.......OO....ObTtO.OO.......',
      '........OtO..ObTbOOtO.......',
      '.........OtTOObTbOtO........',
      '..........OOtTbTbOO.........',
      '............ObTtTO..........',
      '............ObTtTO..........',
      '............ObTtTO..........',
      '............ObTtTO..........',
      '............ObTtTO..........',
      '...........OObTtTOO.........',
      '..........OtTbTtTbTO........', // Flared roots
      '.........OOtTbbbbTbOO.......',
      '.........OOOOOOOOOOOO.......',
      '......zzzZZZZzzzzZZZZzzz....',
      '....zzZZZzzzzzzzzzzzzZZZzz..', // 27: anchor row
      '....ZZzzzzzzzzzzzzzzzzzzZZ..',
      '......ZZZZZZZZZZZZZZZZZZ....',
    ],
  },

  // 2. Jungle Segmented Emerald Bamboo Clump (`bamboo_clump`, 22x30)
  bamboo_clump: {
    width: 22,
    height: 30,
    anchorCol: 11,
    anchorRow: 27,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      L: '#4ADE80', // Bright emerald bamboo leaf spray
      G: '#22C55E', // Fresh bamboo culm green
      g: '#15803D', // Shaded bamboo stalk
      J: '#BBF7D0', // Crisp pale bamboo node joint ring!
      d: '#14532D', // Deep jungle foliage shade
      S: '#57534E', // Mossy base stones
    },
    rows: [
      '........OO....OO......',
      '......OOLLOOOOLgOO....', // Feathery bamboo leaf sprays
      '....OOLLGGgOOLGGGgO...',
      '...OLLGGOOgGOLGOOgGO..',
      '....OOOO.OgGOOO.OgGO..',
      '..OOLLOO.OJJOO..OJJO..', // Pale segmented bamboo joints!
      '.OLLGGgO.OgGOOO.OgGO..',
      '..OOOOgGOOgGOGgOOgGO..',
      '.....OgGOOgGOGgOOgGO..',
      '.....OJJOgGGOJJOOJJO..',
      '...OOOgGOLLGOgGOOgGOO.',
      '..OLLGgGOOLGOgGOOgGLLO',
      '...OOOgGOOJJOgGOOJJOgO',
      '.....OgGOOgGOJJOOgGOO.',
      '.....OJJOgGGOgGOOgGO..',
      '....OOgGOgGGOgGOOgGO..',
      '...OLGgGOJJOOgGOOJJO..',
      '....OOgGOgGGOJJOOgGO..',
      '.....OgGOgGGOgGOOgGO..',
      '.....OJJOgGGOgGOOgGO..',
      '.....OgGOJJOOgGOOJJO..',
      '.....OgGOgGGOJJOOgGO..',
      '.....OgGOgGGOgGOOgGO..',
      '....OOdggdggdggddggOO.',
      '...OSSSSddddddddddSSSO', // Mossy base stones
      '...OOOOOOOOOOOOOOOOOOO',
      '...zzZZZZzzzzzzZZZZzz.',
      '..zZZzzzzzzzzzzzzzzZZz', // 27: anchor row
      '..ZZzzzzzzzzzzzzzzzzZZ',
      '....ZZZZZZZZZZZZZZZZ..',
    ],
  },

  // 3. Lagoon Tropical Coconut Palm (`palm_tree`, 26x30)
  palm_tree: {
    width: 26,
    height: 30,
    anchorCol: 13,
    anchorRow: 27,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      L: '#4ADE80', // Sunlit tropical frond highlight
      G: '#16A34A', // Lush palm frond green
      d: '#14532D', // Frond shadow
      C: '#451A03', // Coconuts clustered under crown!
      T: '#92400E', // Ringed palm trunk base
      t: '#B45309', // Sunlit trunk ring
      b: '#78350F', // Trunk ring groove
    },
    rows: [
      '.......OOOO....OOOO.......',
      '....OOLLLGGO..OGGLLLOO....', // Sweeping tropical palm fronds!
      '..OOLLGGGGdOOOOdGGGGLLOO..',
      '.OLLGGGddOOOOOOOOddGGGLLO.',
      '.OGGddOOLLLLLLLLLLOOddGGO.',
      '..OO..OLLGGGGGGGGLLO..OO..',
      '.....OLGGddCCCCddGGLO.....', // Coconuts clustered at crown!
      '....OLGddOOCCCCOOddGLO....',
      '....OOdO..OCCtTOO..OdOO...',
      '..........OObtTOO.........', // Gracefully curved ringed trunk!
      '...........OTttO..........',
      '...........ObbTO..........',
      '...........OTttO..........',
      '..........OObbTO..........',
      '..........OTttOO..........',
      '..........ObbTO...........',
      '..........OTttO...........',
      '..........ObbTO...........',
      '..........OTttO...........',
      '..........ObbTO...........',
      '..........OTttOO..........',
      '..........ObbTtO..........',
      '..........OTttbO..........',
      '.........OObbTtOO.........',
      '........OOTtttbbOO........',
      '........OOOOOOOOOO........',
      '.....zzzZZZZzzzzZZZZzzz...',
      '....zZZzzzzzzzzzzzzzzZZz..', // 27: anchor row
      '....ZZzzzzzzzzzzzzzzzzZZ..',
      '......ZZZZZZZZZZZZZZZZ....',
    ],
  },

  // 4. Polar Penguin Cove Glacial Ice Arch (`ice_arch`, 28x24)
  ice_arch: {
    width: 28,
    height: 24,
    anchorCol: 14,
    anchorRow: 21,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      W: '#F8FAFC', // Fresh crisp snow cap
      L: '#E0F2FE', // Sparkling ice facet highlight
      I: '#7DD3FC', // Sky-glacial ice midtone
      B: '#38BDF8', // Turquoise Arctic ice
      d: '#0284C7', // Deep cobalt ice shadow inside arch
    },
    rows: [
      '............................',
      '.......OOOOOOOOOOOOOO.......',
      '.....OOWWWWWWWWWWWWWWOO.....', // Fresh snow-capped glacial arch!
      '...OOWWWLLLLLLLLLLLLWWWOO...',
      '..OWWWLLIIIIIIIIIIIILLWWWO..',
      '.OWWLLIIBBBBBBBBBBBBIILLWWO.',
      '.OWLIIBBddddddddddddBBIILLO.',
      'OOLIIBdddOOOOOOOOOOdddBIILOO',
      'OLIIBdOOO..........OOOdBIILO', // Open walk-through ice tunnel!
      'OLIBBdO..............OdBBILO',
      'OIIBBdO..............OdBBIIO',
      'OIIBBdO..............OdBBIIO',
      'OLIBBdO..............OdBBILO',
      'OLIIBdO..............OdBIILO',
      'OIIBddO..............OddBIIO',
      'OWWIIBO..............OBIIWWO',
      'OWWWIIO..............OIIWWWO', // Snow-drifted arch pillars
      'OLIIBddO............OddBIILO',
      'OdddBBdO............OdBBdddO',
      'OOOOOOOO............OOOOOOOO',
      'zzZZZZzz............zzZZZZzz',
      'zZZzzzzZZzzzzzzzzzzZZzzzzZZz', // 21: anchor row
      '.ZZzzzzzzzzzzzzzzzzzzzzzzZZ.',
      '...ZZZZZZZZZZZZZZZZZZZZZZ...',
    ],
  },

  // 5. Savanna Granite Kopje Boulder Outcrop (`kopje_rock`, 26x22)
  kopje_rock: {
    width: 26,
    height: 22,
    anchorCol: 13,
    anchorRow: 19,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      L: '#E7E5E4', // Sun-bleached warm granite top ledge
      R: '#A8A29E', // Warm savanna granite midtone
      r: '#78716C', // Shaded boulder face
      d: '#57534E', // Deep rock fissure
      G: '#CA8A04', // Golden savanna grass tufts at base
      g: '#EAB308',
    },
    rows: [
      '..........................',
      '.........OOOOOOOOO........',
      '.......OOLLLLLLLLROO......', // Sun-warmed flat lion-rock ledge!
      '......OLLRRRRRRRRRrRO.....',
      '.....OLRRRRRRRRddrrrRO....',
      '...OOORRRRRRdddRRRRrrRO...',
      '..OLLLRRRRRdRRRRRRRRrrRO..',
      '.OLLRRRRRRRRRRRRRdddrrrRO.',
      '.ORRRRRddRRRRRRRddrrrrrdO.',
      'OORRRRddRRRRRRRRrrrrrrrddO',
      'OLRRRRdRRRRRRRRrrrddrrrrdO',
      'ORRRRRRRRRRRRRrrrddrrrrddO',
      'ORrrrRRRRRRRRrrrrdrrrrdddO',
      'OrrrrrddddddrrrrrrrrrddddO',
      'OggGrrrrddrrrrrrrrddddddOO', // Golden savanna grass tufts!
      'OGgGGrrrrrrrrddddddddddgGO',
      'OOGGGddddddddddddddddGGGOO',
      '.OOOOOOOOOOOOOOOOOOOOOOOO.',
      '..zzZZZZzzzzzzzzzzZZZZzz..',
      '.zZZzzzzzzzzzzzzzzzzzzZZz.', // 19: anchor row
      '..ZZzzzzzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZZZZZ....',
    ],
  },

  // 6. Safari Timber Habitat Signboard (`habitat_sign`, 20x26)
  habitat_sign: {
    width: 20,
    height: 26,
    anchorCol: 10,
    anchorRow: 23,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      W: '#92400E', // Cedar timber frame & posts
      w: '#B45309', // Sunlit wood bevel
      d: '#451A03', // Dark timber grain
      G: '#166534', // Zoo green header banner
      C: '#FEF3C7', // Cream exhibit info plaque
      P: '#D97706', // Amber paw-print / map icon
      B: '#1E293B', // Sign text lines
    },
    rows: [
      '....................',
      '..OOOOOOOOOOOOOOOO..',
      '.OwwwwwwwwwwwwwwwwO.', // Pitched wooden roof cap!
      '.OWWWWWWWWWWWWWWWWO.',
      '..OOOGGGGGGGGGGOOO..', // Forest-green exhibit header bar
      '..OWOGGGGGGGGGGOwO..',
      '..OWOCCCCCCCCCCOwO..', // Cream informational plaque
      '..OWOCPPCCCCBBCOwO..', // Paw icon + exhibit text lines
      '..OWOCPPCCCBBBCOwO..',
      '..OWOCCCCCCCCCCOwO..',
      '..OWOCBBBBBBBBCOwO..',
      '..OWOCCCCCCCCCCOwO..',
      '..OWWWWWWWWWWWWWWO..',
      '..OOOOOOOOOOOOOOOO..',
      '....OWdO....OWdO....', // Dual sturdy timber posts
      '....OWdO....OWdO....',
      '....OWdO....OWdO....',
      '....OWdO....OWdO....',
      '....OWdO....OWdO....',
      '....OWdO....OWdO....',
      '....OWdO....OWdO....',
      '...OOWdOO..OOWdOO...',
      '...OOOOOO..OOOOOO...',
      '..zzZZZZzzzzZZZZzz..', // 23: anchor row
      '..ZZzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZ....',
    ],
  },

  // 7. Rustic Zoo Split-Rail Enclosure Fence (`wooden_fence`, 26x22)
  wooden_fence: {
    width: 26,
    height: 22,
    anchorCol: 13,
    anchorRow: 19,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      W: '#92400E', // Warm cedar timber rail
      w: '#D97706', // Sunlit top rail edge
      d: '#78350F', // Shaded lower grain
      I: '#475569', // Iron bolt hardware
      S: '#A8A29E', // Low cobblestone curb
      s: '#78716C',
    },
    rows: [
      '..........................',
      '..........................',
      '..........................',
      '...OOOO....OOOO....OOOO...', // Three sturdy vertical fence posts
      '..OwwwwO..OwwwwO..OwwwwO..',
      '..OWWWdO..OWWWdO..OWWWdO..',
      '.OOWIWdOOOOWIWdOOOOWIWdOO.', // Iron bolts + upper horizontal rail!
      '.OwwwwwwwwwwwwwwwwwwwwwwO.',
      '.OWWWWWWWWWWWWWWWWWWWWWdO.',
      '.OOddddOOOOddddOOOOddddOO.',
      '...OWWdO...OWWdO...OWWdO..', // Open viewing gap between rails
      '...OWWdO...OWWdO...OWWdO..',
      '.OOWIWdOOOOWIWdOOOOWIWdOO.', // Lower horizontal timber rail!
      '.OwwwwwwwwwwwwwwwwwwwwwwO.',
      '.OWWWWWWWWWWWWWWWWWWWWWdO.',
      '.OOddddOOOOddddOOOOddddOO.',
      '..OSssSO..OSssSO..OSssSO..', // Stone post footings
      '..OOOOOO..OOOOOO..OOOOOO..',
      '..zzZZZZzzzzZZZZzzzzZZZZ..',
      '.zZZzzzzzzzzzzzzzzzzzzZZz.', // 19: anchor row
      '..ZZzzzzzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZZZZZ....',
    ],
  },

  // 8. Animal Feeding Trough Piled with Hay, Apples & Greens (`feeding_trough`, 24x22)
  feeding_trough: {
    width: 24,
    height: 22,
    anchorCol: 12,
    anchorRow: 19,
    palette: {
      ...COMMON_OUTLINE_AND_SHADOW,
      Y: '#EAB308', // Golden hay mound
      y: '#FEF08A', // Sunlit straw wisps
      R: '#EF4444', // Crisp red zoo apples!
      G: '#22C55E', // Fresh leafy greens
      W: '#92400E', // Heavy cedar trough planks
      w: '#B45309', // Trough rim highlight
      d: '#78350F', // Wood shadow
      M: '#94A3B8', // Galvanized steel corner brackets
    },
    rows: [
      '........................',
      '........................',
      '........................',
      '.........OOOOOO.........',
      '......OOOyYYYYyOOO......', // Piled golden hay + fresh produce!
      '....OOyYYRRYYGGYYyOO....', // Red apples & leafy greens nestled in hay!
      '...OyYYYYRRYYGGYYYYyO...',
      '..OyYYYYYYYYYYYYYYYYyO..',
      '.OOOOOOOOOOOOOOOOOOOOOO.',
      '.OMwwwwwwwwwwwwwwwwwwMO.', // Galvanized steel corner bands + cedar rim
      '.OMWWWWWWWWWWWWWWWWWWMO.',
      '..OMWWWWddddddddWWWWMO..', // Sloped wooden trough basin
      '..OMWWWWWWWWWWWWWWWWMO..',
      '..OMddddddddddddddddMO..',
      '...OOOOOOOOOOOOOOOOOO...',
      '....OWdO........OWdO....', // Sturdy trestle legs
      '....OWdO........OWdO....',
      '...OOWdOO......OOWdOO...',
      '...OOOOOO......OOOOOO...',
      '..zzZZZZzzzzzzzzZZZZzz..', // 19: anchor row
      '..ZZzzzzzzzzzzzzzzzzZZ..',
      '....ZZZZZZZZZZZZZZZZ....',
    ],
  },
};

// ---------------------------------------------------------------------------
// Hex Color Multi-Tone Shading Utilities (for Dynamic Visitor Color Diversity)
// ---------------------------------------------------------------------------

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    return [r, g, b];
  }
  return null;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function toHexRgb(r: number, g: number, b: number): string {
  const hr = clampByte(r).toString(16).padStart(2, '0');
  const hg = clampByte(g).toString(16).padStart(2, '0');
  const hb = clampByte(b).toString(16).padStart(2, '0');
  return `#${hr}${hg}${hb}`.toUpperCase();
}

export function adjustHexBrightness(hex: string, delta: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  return toHexRgb(rgb[0] + delta, rgb[1] + delta, rgb[2] + delta);
}

function resolveEffectivePalette(
  basePalette: Readonly<Record<string, string>>,
  overrides?: ZooCrowdPaletteOverrides,
): Readonly<Record<string, string>> {
  if (!overrides) return basePalette;
  const hasAny =
    overrides.topColor ||
    overrides.innerColor ||
    overrides.pantsColor ||
    overrides.skinColor ||
    overrides.hairColor ||
    overrides.accentColor;
  if (!hasAny) return basePalette;

  const next: Record<string, string> = { ...basePalette };
  if (overrides.topColor) {
    next.T = overrides.topColor;
    next.t = adjustHexBrightness(overrides.topColor, 26);
    next.u = adjustHexBrightness(overrides.topColor, -28);
  }
  if (overrides.innerColor) {
    next.I = overrides.innerColor;
    next.i = adjustHexBrightness(overrides.innerColor, -20);
  }
  if (overrides.pantsColor) {
    next.P = overrides.pantsColor;
    next.p = adjustHexBrightness(overrides.pantsColor, -24);
  }
  if (overrides.skinColor) {
    next.K = overrides.skinColor;
    next.k = adjustHexBrightness(overrides.skinColor, -20);
    next.d = adjustHexBrightness(overrides.skinColor, -42);
  }
  if (overrides.hairColor) {
    next.H = overrides.hairColor;
    next.h = adjustHexBrightness(overrides.hairColor, 28);
  }
  if (overrides.accentColor) {
    next.A = overrides.accentColor;
    next.a = adjustHexBrightness(overrides.accentColor, 26);
  }
  return next;
}

// ---------------------------------------------------------------------------
// Matrix Inspection API (for deterministic unit tests & collision checks)
// ---------------------------------------------------------------------------

function buildResolvedMatrix(id: string, def: SpriteDefinition): ResolvedSpriteMatrix {
  const pixels: (string | null)[][] = def.rows.map((row) => {
    const out: (string | null)[] = [];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') {
        out.push(null);
      } else {
        out.push(def.palette[ch] ?? null);
      }
    }
    return out;
  });

  return {
    id,
    width: def.width,
    height: def.height,
    anchorCol: def.anchorCol,
    anchorRow: def.anchorRow,
    rows: def.rows,
    palette: def.palette,
    pixels,
  };
}

const RESOLVED_MATRIX_CACHE = new Map<string, ResolvedSpriteMatrix>();

export function getZookeeperPixelMatrix(pose: ZookeeperPose = 'bucket'): ResolvedSpriteMatrix {
  const key = `zookeeper_${pose}`;
  const cached = RESOLVED_MATRIX_CACHE.get(key);
  if (cached) return cached;

  const rows = ZOOKEEPER_POSE_ROWS[pose];
  if (!rows) {
    throw new Error(`Unknown zookeeper pose: ${String(pose)}`);
  }

  const resolved = buildResolvedMatrix(key, {
    width: ZOO_SPRITE_WIDTH,
    height: ZOO_SPRITE_HEIGHT,
    anchorCol: ZOO_SPRITE_CENTER_COL,
    anchorRow: ZOO_SPRITE_FOOT_ROW,
    rows,
    palette: ZOOKEEPER_PALETTE,
  });
  RESOLVED_MATRIX_CACHE.set(key, resolved);
  return resolved;
}

export function getZooCrowdPixelMatrix(variant: ZooCrowdVariant): ResolvedSpriteMatrix {
  const key = `crowd_${variant}`;
  const cached = RESOLVED_MATRIX_CACHE.get(key);
  if (cached) return cached;

  const def = CROWD_SPRITE_DEFINITIONS[variant];
  if (!def) {
    throw new Error(`Unknown zoo crowd variant: ${String(variant)}`);
  }

  const resolved = buildResolvedMatrix(key, def);
  RESOLVED_MATRIX_CACHE.set(key, resolved);
  return resolved;
}

export function getZooAnimalPixelMatrix(animal: ZooAnimalKind): ResolvedSpriteMatrix {
  const key = `animal_${animal}`;
  const cached = RESOLVED_MATRIX_CACHE.get(key);
  if (cached) return cached;

  const def = ZOO_ANIMAL_DEFINITIONS[animal];
  if (!def) {
    throw new Error(`Unknown zoo animal kind: ${String(animal)}`);
  }

  const resolved = buildResolvedMatrix(key, def);
  RESOLVED_MATRIX_CACHE.set(key, resolved);
  return resolved;
}

export function getZooPropPixelMatrix(prop: ZooPropKind): ResolvedSpriteMatrix {
  const key = `prop_${prop}`;
  const cached = RESOLVED_MATRIX_CACHE.get(key);
  if (cached) return cached;

  const def = ZOO_PROP_DEFINITIONS[prop];
  if (!def) {
    throw new Error(`Unknown zoo prop kind: ${String(prop)}`);
  }

  const resolved = buildResolvedMatrix(key, def);
  RESOLVED_MATRIX_CACHE.set(key, resolved);
  return resolved;
}

/**
 * Returns the scaled pixel bounding dimensions `{ width, height }` for a
 * habitat prop (`pixelScale` defaults to `2`).
 */
export function getZooPropBounds(
  prop: ZooPropKind,
  pixelScale: number = 2,
): { width: number; height: number } {
  const def = ZOO_PROP_DEFINITIONS[prop];
  if (!def) {
    throw new Error(`Unknown zoo prop kind: ${String(prop)}`);
  }
  const scale = pixelScale > 0 ? pixelScale : 2;
  return {
    width: Math.round(def.width * scale),
    height: Math.round(def.height * scale),
  };
}

/**
 * Returns the scaled pixel bounding dimensions `{ width, height }` for a
 * zoo animal (`pixelScale` defaults to `2`).
 */
export function getZooAnimalBounds(
  animal: ZooAnimalKind,
  pixelScale: number = 2,
): { width: number; height: number } {
  const def = ZOO_ANIMAL_DEFINITIONS[animal];
  if (!def) {
    throw new Error(`Unknown zoo animal kind: ${String(animal)}`);
  }
  const scale = pixelScale > 0 ? pixelScale : 2;
  return {
    width: Math.round(def.width * scale),
    height: Math.round(def.height * scale),
  };
}

// ---------------------------------------------------------------------------
// Ultra-Fast Offscreen Stamp Cache + Run-Length Fallback Renderer (<1ms/frame)
// ---------------------------------------------------------------------------

type StampSurface = OffscreenCanvas | HTMLCanvasElement;

const STAMP_SURFACE_CACHE = new Map<string, StampSurface | null>();
const MAX_STAMP_CACHE_ENTRIES = 512;

function create1xSurface(width: number, height: number): StampSurface | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return null;
}

/**
 * Stamps horizontal spans of identical color directly using integer `fillRect`.
 * Used both to populate the 1x offscreen cache once and as a deterministic
 * fallback in headless Node unit tests where `document` / `OffscreenCanvas` is absent.
 */
function stampMatrixRuns(
  ctx: Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect'>,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  originX: number,
  originY: number,
  pixelScale: number,
  facing: -1 | 1,
): void {
  const height = rows.length;
  for (let r = 0; r < height; r++) {
    const row = rows[r];
    const width = row.length;
    let c = 0;
    while (c < width) {
      const sym = row[c];
      if (sym === '.' || sym === ' ') {
        c++;
        continue;
      }
      const color = palette[sym];
      if (!color) {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < width && row[end] === sym) {
        end++;
      }
      const span = end - c;
      const drawCol = facing === -1 ? width - end : c;
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(originX + drawCol * pixelScale),
        Math.round(originY + r * pixelScale),
        Math.max(1, Math.round(span * pixelScale)),
        Math.max(1, Math.round(pixelScale)),
      );
      c = end;
    }
  }
}

function getOrCreateCachedStamp(
  cacheKey: string,
  width: number,
  height: number,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  facing: -1 | 1,
): StampSurface | null {
  if (STAMP_SURFACE_CACHE.has(cacheKey)) {
    return STAMP_SURFACE_CACHE.get(cacheKey) ?? null;
  }
  const surface = create1xSurface(width, height);
  if (!surface) {
    STAMP_SURFACE_CACHE.set(cacheKey, null);
    return null;
  }
  const sctx = surface.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!sctx) {
    STAMP_SURFACE_CACHE.set(cacheKey, null);
    return null;
  }
  sctx.imageSmoothingEnabled = false;
  stampMatrixRuns(sctx, rows, palette, 0, 0, 1, facing);

  if (STAMP_SURFACE_CACHE.size >= MAX_STAMP_CACHE_ENTRIES) {
    const oldestKey = STAMP_SURFACE_CACHE.keys().next().value;
    if (oldestKey !== undefined) {
      STAMP_SURFACE_CACHE.delete(oldestKey);
    }
  }
  STAMP_SURFACE_CACHE.set(cacheKey, surface);
  return surface;
}

function renderSpriteAnchored(
  ctx: CanvasRenderingContext2D,
  cacheKey: string,
  width: number,
  height: number,
  anchorCol: number,
  anchorRow: number,
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  x: number,
  y: number,
  pixelScale: number,
  facing: -1 | 1,
): void {
  const scale = pixelScale > 0 ? pixelScale : 2;
  const effectiveAnchorCol = facing === -1 ? width - anchorCol : anchorCol;
  const destX = Math.round(x - effectiveAnchorCol * scale);
  const destY = Math.round(y - anchorRow * scale);
  const destW = Math.max(1, Math.round(width * scale));
  const destH = Math.max(1, Math.round(height * scale));

  ctx.imageSmoothingEnabled = false;

  const canBlit = typeof ctx.drawImage === 'function';
  if (canBlit) {
    const stamp = getOrCreateCachedStamp(cacheKey, width, height, rows, palette, facing);
    if (stamp) {
      ctx.drawImage(stamp as CanvasImageSource, destX, destY, destW, destH);
      return;
    }
  }

  stampMatrixRuns(ctx, rows, palette, destX, destY, scale, facing);
}

// ---------------------------------------------------------------------------
// Public Rendering Functions
// ---------------------------------------------------------------------------

/**
 * Draws the Hero Zookeeper pixel sprite anchored horizontally at `x` with boot
 * soles resting at `y` (`ZOO_SPRITE_FOOT_ROW = 25`, ground shadow on rows 26..27).
 */
export function drawZookeeperSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts?: ZookeeperRenderOptions | number,
  poseArg: ZookeeperPose = 'bucket',
): void {
  const pixelScale =
    typeof opts === 'number' ? opts : (opts?.pixelScale ?? 2);
  const pose: ZookeeperPose =
    typeof opts === 'number' ? poseArg : (opts?.pose ?? 'bucket');
  const facing: -1 | 1 =
    typeof opts === 'number' ? 1 : (opts?.facing ?? 1);

  const rows = ZOOKEEPER_POSE_ROWS[pose] ?? ZOOKEEPER_POSE_ROWS.bucket;
  const cacheKey = `zookeeper:${pose}:${facing}`;

  renderSpriteAnchored(
    ctx,
    cacheKey,
    ZOO_SPRITE_WIDTH,
    ZOO_SPRITE_HEIGHT,
    ZOO_SPRITE_CENTER_COL,
    ZOO_SPRITE_FOOT_ROW,
    rows,
    ZOOKEEPER_PALETTE,
    x,
    y,
    pixelScale,
    facing,
  );
}

/**
 * Draws a razor-sharp pixel-art Zookeeper portrait with top-left corner at `(x, y)`
 * using integer `pixelScale` (`3` -> `60x84px`).
 */
export function drawZookeeperPortrait(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pixelScale: number = 3,
  pose: ZookeeperPose = 'bucket',
): void {
  const scale = Math.max(1, Math.round(pixelScale));
  const rows = ZOOKEEPER_POSE_ROWS[pose] ?? ZOOKEEPER_POSE_ROWS.bucket;
  const destX = Math.round(x);
  const destY = Math.round(y);

  ctx.imageSmoothingEnabled = false;

  if (typeof ctx.drawImage === 'function') {
    const stamp = getOrCreateCachedStamp(
      `zookeeper:${pose}:1`,
      ZOO_SPRITE_WIDTH,
      ZOO_SPRITE_HEIGHT,
      rows,
      ZOOKEEPER_PALETTE,
      1,
    );
    if (stamp) {
      ctx.drawImage(
        stamp as CanvasImageSource,
        destX,
        destY,
        ZOO_SPRITE_WIDTH * scale,
        ZOO_SPRITE_HEIGHT * scale,
      );
      return;
    }
  }

  stampMatrixRuns(ctx, rows, ZOOKEEPER_PALETTE, destX, destY, scale, 1);
}

/**
 * Renders a framed, integer-scaled Zookeeper upper-body portrait directly into
 * a square `size x size` 2D context (e.g. `60x60` HUD Wanted badge), framing
 * the wide-brim tan safari hat with green hatband, forest-green utility vest
 * over khaki shirt, and silver feeding bucket with orange carrot.
 */
export function renderZookeeperPortraitBadge(
  ctx: CanvasRenderingContext2D,
  size: number = 60,
  pose: ZookeeperPose = 'bucket',
): void {
  const boxSize = Math.max(24, Math.round(size));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (typeof ctx.clearRect === 'function') {
    ctx.clearRect(0, 0, boxSize, boxSize);
  }
  ctx.fillStyle = '#EEF5EC';
  ctx.fillRect(0, 0, boxSize, boxSize);

  // Integer pixel scale keeps every pixel edge razor-sharp (size=60 -> scale=3 -> 60px wide)
  const pixelScale = Math.max(2, Math.floor(boxSize / 19));
  // Frame rows 1..20 cleanly: safari hat dome (row 1) through silver bucket base (row 19)
  const spriteW = ZOO_SPRITE_WIDTH * pixelScale;
  const offsetX = Math.round((boxSize - spriteW) * 0.5);
  const offsetY = Math.round(boxSize * 0.04 - 1 * pixelScale);

  drawZookeeperPortrait(ctx, offsetX, offsetY, pixelScale, pose);
  ctx.restore();
}

/**
 * Creates and returns a standalone `size x size` `HTMLCanvasElement`
 * pre-rendered with the Zookeeper portrait badge, or `null` in headless Node.
 */
export function renderZookeeperPortraitCanvas(
  size: number = 60,
  pose: ZookeeperPose = 'bucket',
): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const boxSize = Math.max(24, Math.round(size));
  const canvas = document.createElement('canvas');
  canvas.width = boxSize;
  canvas.height = boxSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  renderZookeeperPortraitBadge(ctx, boxSize, pose);
  return canvas;
}

/**
 * Draws one of the 12 zoo crowd variants (4 lookalike decoys + 8 visitor archetypes)
 * anchored horizontally at `x` with shoe soles at `y`.
 *
 * Lookalike decoys preserve their canonical trait palettes by default so Vision
 * never confuses them with the Zookeeper, while visitor archetypes support
 * multi-tone `topColor`, `innerColor`, `pantsColor`, `skinColor`, `hairColor`,
 * and `accentColor` overrides.
 */
export function drawZooCrowdSprite(
  ctx: CanvasRenderingContext2D,
  variant: ZooCrowdVariant,
  x: number,
  y: number,
  opts?: ZooCrowdSpriteOptions | number,
): void {
  const def = CROWD_SPRITE_DEFINITIONS[variant];
  if (!def) {
    throw new Error(`Unknown zoo crowd sprite variant: ${String(variant)}`);
  }

  const pixelScale =
    typeof opts === 'number' ? opts : (opts?.pixelScale ?? 2);
  const facing: -1 | 1 =
    typeof opts === 'number' ? 1 : (opts?.facing ?? 1);
  const overrides = typeof opts === 'number' ? undefined : opts;

  const isDecoy = variant.startsWith('decoy_');
  const palette = isDecoy
    ? def.palette
    : resolveEffectivePalette(def.palette, overrides);

  const overrideSig =
    isDecoy || !overrides
      ? 'base'
      : `${overrides.topColor ?? ''}|${overrides.innerColor ?? ''}|${overrides.pantsColor ?? ''}|${overrides.skinColor ?? ''}|${overrides.hairColor ?? ''}|${overrides.accentColor ?? ''}`;

  const cacheKey = `zoocrowd:${variant}:${facing}:${overrideSig}`;

  renderSpriteAnchored(
    ctx,
    cacheKey,
    def.width,
    def.height,
    def.anchorCol,
    def.anchorRow,
    def.rows,
    palette,
    x,
    y,
    pixelScale,
    facing,
  );
}

/**
 * Draws one of the 10 multi-shaded pixel-art zoo animals anchored at bottom-center `(x, y)`.
 */
export function drawZooAnimalSprite(
  ctx: CanvasRenderingContext2D,
  animal: ZooAnimalKind,
  x: number,
  y: number,
  opts?: ZooAnimalRenderOptions | number,
): void {
  const def = ZOO_ANIMAL_DEFINITIONS[animal];
  if (!def) {
    throw new Error(`Unknown zoo animal kind: ${String(animal)}`);
  }

  const pixelScale =
    typeof opts === 'number' ? opts : (opts?.pixelScale ?? 2);
  const facing: -1 | 1 =
    typeof opts === 'number' ? 1 : (opts?.facing ?? 1);

  const cacheKey = `zooanimal:${animal}:${facing}`;

  renderSpriteAnchored(
    ctx,
    cacheKey,
    def.width,
    def.height,
    def.anchorCol,
    def.anchorRow,
    def.rows,
    def.palette,
    x,
    y,
    pixelScale,
    facing,
  );
}

/**
 * Draws one of the 8 zoo habitat props anchored at bottom-center `(x, y)`.
 */
export function drawZooPropSprite(
  ctx: CanvasRenderingContext2D,
  prop: ZooPropKind,
  x: number,
  y: number,
  opts?: ZooPropRenderOptions | number,
): void {
  const def = ZOO_PROP_DEFINITIONS[prop];
  if (!def) {
    throw new Error(`Unknown zoo prop kind: ${String(prop)}`);
  }

  const pixelScale =
    typeof opts === 'number' ? opts : (opts?.pixelScale ?? 2);
  const facing: -1 | 1 =
    typeof opts === 'number' ? 1 : (opts?.facing ?? 1);

  const cacheKey = `zooprop:${prop}:${facing}`;

  renderSpriteAnchored(
    ctx,
    cacheKey,
    def.width,
    def.height,
    def.anchorCol,
    def.anchorRow,
    def.rows,
    def.palette,
    x,
    y,
    pixelScale,
    facing,
  );
}
