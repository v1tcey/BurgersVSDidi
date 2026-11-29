import { Faction } from '../types';

export interface CharacterPreset {
  name: string;
  faction: Faction;
}

export const BURGERS_VS_DIDI_ROSTER: CharacterPreset[] = [
  { name: 'Саня (Hovyx)', faction: 'red' },
  { name: 'Витцей (v1tcey)', faction: 'blue' },
  { name: 'Oskar', faction: 'blue' },
  { name: 'Nupik_Sigma', faction: 'blue' },
  { name: 'Matya_Play', faction: 'blue' },
  { name: 'Shap', faction: 'blue' },
  { name: 'sl4ky', faction: 'blue' }
];

export const CAPITALS = [
  {
    id: 'cap_didi',
    name: 'ДИДИЛЕНД',
    subtitle: 'Столица Революции',
    faction: 'blue' as Faction,
    x: 292,
    y: 465
  },
  {
    id: 'cap_burgers',
    name: 'МЫ БУРГЕРЫ',
    subtitle: 'Столица Диктатуры (Саня)',
    faction: 'red' as Faction,
    x: 1155,
    y: 465
  }
];

export const BURGER_Y_MIN = 115;
export const BURGER_Y_MAX = 785;

/**
 * Computes exact horizontal span [leftX, rightX] of the 16:9 Burger landmass at height y.
 */
export function getBurgerBoundsAtY(y: number): { leftX: number; rightX: number } | null {
  if (y < BURGER_Y_MIN || y > BURGER_Y_MAX) return null;

  const cx = 800;

  // 1. Top Bun Dome (y: 115 .. 315)
  if (y <= 315) {
    const t = (315 - y) / 200; // 1 at apex, 0 at base of dome
    const dx = 550 * Math.sqrt(Math.max(0, 1 - t * t));
    return { leftX: cx - dx, rightX: cx + dx };
  }

  // 2. Lettuce Layer (y: 315 .. 405) — wavy outer peninsula leaves
  if (y <= 405) {
    const u = (y - 315) / 90; // 0..1
    const wave = Math.sin(u * Math.PI) * 78;
    const leftWave = Math.sin(u * Math.PI * 2.5) * 14;
    const rightWave = Math.cos(u * Math.PI * 2.2) * 14;
    return {
      leftX: cx - (550 + wave + leftWave),
      rightX: cx + (550 + wave + rightWave)
    };
  }

  // 3. Cheese & Patty Core (y: 405 .. 615) — wide rounded burger middle
  if (y <= 615) {
    const u = (y - 405) / 210; // 0..1
    const pattyBulge = Math.sin(u * Math.PI) * 32;
    const cheeseFlare = u < 0.45 ? Math.sin((u / 0.45) * Math.PI) * 18 : 0;
    return {
      leftX: cx - (572 + pattyBulge + cheeseFlare * 0.6),
      rightX: cx + (572 + pattyBulge + cheeseFlare)
    };
  }

  // 4. Bottom Bun Base (y: 615 .. 785)
  const v = (y - 615) / 170; // 0..1
  if (v < 0.72) {
    const k = v / 0.72;
    const dx = 552 - k * 55;
    return { leftX: cx - dx, rightX: cx + dx };
  }
  const b = (v - 0.72) / 0.28; // 0..1 rounded bottom corner
  const dx = 497 * Math.sqrt(Math.max(0, 1 - b * b * 0.92));
  return { leftX: cx - dx, rightX: cx + dx };
}

/**
 * Generates smooth closed SVG path for the Burger Continent clip & coastline.
 */
function generateBurgerContinentPath(): string {
  const step = 10;
  const rightPts: Array<{ x: number; y: number }> = [];
  const leftPts: Array<{ x: number; y: number }> = [];

  for (let y = BURGER_Y_MIN + 2; y <= BURGER_Y_MAX - 2; y += step) {
    const bounds = getBurgerBoundsAtY(y);
    if (bounds) {
      rightPts.push({ x: Number(bounds.rightX.toFixed(1)), y });
      leftPts.push({ x: Number(bounds.leftX.toFixed(1)), y });
    }
  }

  const allPts = [
    { x: 800, y: BURGER_Y_MIN },
    ...rightPts,
    { x: 800, y: BURGER_Y_MAX },
    ...leftPts.reverse()
  ];

  // Smooth closed Catmull-Rom spline
  const n = allPts.length;
  let d = `M ${allPts[0].x} ${allPts[0].y}`;
  for (let i = 0; i < n; i++) {
    const p0 = allPts[(i - 1 + n) % n];
    const p1 = allPts[i];
    const p2 = allPts[(i + 1) % n];
    const p3 = allPts[(i + 2) % n];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
      1
    )} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return `${d} Z`;
}

export const BURGER_CONTINENT_PATH = generateBurgerContinentPath();

// Subtle internal tactical layer divider curves so the Burger layers remain recognizable
export const BURGER_LAYER_LINES = [
  // Top bun bottom seam
  'M 250 314 Q 800 296 1350 314',
  // Wavy lettuce ridge
  'M 185 385 Q 340 425 495 385 T 800 390 T 1105 385 T 1415 385',
  // Cheese melt triangles
  'M 215 445 L 360 445 L 440 508 L 535 445 L 775 445 L 860 518 L 950 445 L 1220 445 L 1295 498 L 1385 445',
  // Patty / Bottom bun seam
  'M 248 616 Q 800 634 1352 616'
];

// Sesame-seed tactical outposts on the upper bun plateau
export const BURGER_SESAME_NODES = [
  { x: 520, y: 215, r: 9, rot: -18 },
  { x: 675, y: 170, r: 10, rot: 12 },
  { x: 830, y: 155, r: 9, rot: -8 },
  { x: 985, y: 185, r: 10, rot: 22 },
  { x: 1120, y: 235, r: 8, rot: -25 },
  { x: 420, y: 265, r: 8, rot: 14 },
  { x: 750, y: 245, r: 9, rot: -14 },
  { x: 925, y: 260, r: 8, rot: 16 }
];

// Precompute 65 horizontal scanlines for ultra-fast real area percentage calculation
export const BURGER_SCANLINES = (() => {
  const rows: Array<{ y: number; leftX: number; rightX: number; width: number }> = [];
  for (let y = BURGER_Y_MIN + 8; y <= BURGER_Y_MAX - 8; y += 10) {
    const b = getBurgerBoundsAtY(y);
    if (b && b.rightX > b.leftX) {
      rows.push({ y, leftX: b.leftX, rightX: b.rightX, width: b.rightX - b.leftX });
    }
  }
  return rows;
})();

export const TOTAL_BURGER_AREA_WIDTH = BURGER_SCANLINES.reduce(
  (sum, r) => sum + r.width,
  0
);