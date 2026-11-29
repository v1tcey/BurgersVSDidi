export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 900;

// Deterministic organic tactical offsets to create realistic salients & pockets
const SEGMENTS = 30;
const SALIENT_PROFILE = [
  14, -22, -38, -12, 26, 48, 32, -8, -42, -56, -24, 16, 44, 62, 34,
  -14, -46, -28, 12, 38, 52, 18, -22, -48, -32, 8, 36, 22, -16, -28, 10
];

export interface FrontlineGeometry {
  frontlinePath: string;
  bluePath: string;
  redPath: string;
  centerPoints: Array<{ x: number; y: number }>;
}

const clamp = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, val));

export function buildFrontlineGeometry(percent: number): FrontlineGeometry {
  const safePercent = clamp(percent, 0, 100);
  const baseX = (safePercent / 100) * MAP_WIDTH;
  // Smoothly taper jagged amplitude near 0% and 100% edges so borders close cleanly
  const edgeTaper = Math.min(1, safePercent / 5.5, (100 - safePercent) / 5.5);

  const points: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= SEGMENTS; i++) {
    const y = -20 + (i / SEGMENTS) * (MAP_HEIGHT + 40);
    const baseJitter = SALIENT_PROFILE[i % SALIENT_PROFILE.length];
    // Subtle dynamic morphing as the frontline advances/retreats
    const dynamicWave =
      Math.sin(i * 0.65 + safePercent * 0.085) * 18 +
      Math.cos(i * 1.2 - safePercent * 0.05) * 10;

    const x = clamp(
      baseX + (baseJitter + dynamicWave) * edgeTaper,
      0,
      MAP_WIDTH
    );
    points.push({ x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) });
  }

  const lineCommands = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');

  const bluePath = `M 0 -20 ${points
    .map((pt) => `L ${pt.x} ${pt.y}`)
    .join(' ')} L 0 ${MAP_HEIGHT + 20} Z`;

  const redPath = `M ${MAP_WIDTH} -20 ${points
    .map((pt) => `L ${pt.x} ${pt.y}`)
    .join(' ')} L ${MAP_WIDTH} ${MAP_HEIGHT + 20} Z`;

  return {
    frontlinePath: lineCommands,
    bluePath,
    redPath,
    centerPoints: points
  };
}

export function buildArrowGeometry(
  x1: number,
  y1: number,
  x2: number,
  y2: number
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  // Curve direction subtly arched upwards/perpendicular for military map aesthetics
  const nx = -dy / len;
  const ny = dx / len;
  const curveAmt = Math.min(85, len * 0.18);

  const cx = mx + nx * curveAmt;
  const cy = my + ny * curveAmt;

  const path = `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(
    1
  )} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;

  const angle = Math.atan2(y2 - cy, x2 - cx) * (180 / Math.PI);

  return { path, angle };
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}