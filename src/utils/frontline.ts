import { FrontlinePoint } from '../types';
import {
  BURGER_SCANLINES,
  CAPITALS,
  TOTAL_BURGER_AREA_WIDTH
} from './burgerMap';

export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 900;

export const FRONTLINE_Y_LEVELS = [
  70, 165, 260, 355, 450, 545, 640, 735, 830
];

const clamp = (val: number, min: number, max: number) =>
  Math.max(min, Math.min(max, val));

/**
 * Builds a smooth rounded preset frontline for a target Blue control percentage (0..100).
 * - At 15% (default Scene 1): Blue underground enclave on the left edge around Дидиленд.
 * - At 85%..96%: Curves smoothly around Мы Бургеры (Саня) forming a shrinking Red island/pocket.
 * - At 100%: Complete Blue victory across the entire Burger.
 */
export function buildPresetFrontlinePoints(percent: number): FrontlinePoint[] {
  const p = clamp(percent, 0, 100);
  const redCap = CAPITALS[1]; // Мы Бургеры (1155, 465)

  return FRONTLINE_Y_LEVELS.map((y, idx) => {
    const norm = idx / (FRONTLINE_Y_LEVELS.length - 1); // 0..1 top to bottom
    const centerBell = Math.sin(norm * Math.PI); // 0 at ends, 1 in middle

    let x: number;
    if (p <= 0) {
      x = 120;
    } else if (p >= 100) {
      x = 1490;
    } else if (p <= 25) {
      // Smooth rounded underground pocket on the left side around Дидиленд (292, 465)
      const t = p / 25;
      const base = 140 + t * 235;
      const arc = centerBell * (75 + t * 80);
      x = base + arc;
    } else if (p < 76) {
      // Smooth rounded advance left -> right across the burger
      const t = (p - 25) / 51;
      const base = 375 + t * 710;
      const gentleWave = Math.sin(norm * Math.PI * 2 + t * 2.2) * 32 + centerBell * 45;
      x = base + gentleWave;
    } else {
      // 76..99: Red shrinks into a smooth rounded pocket/island around Саня (Мы Бургеры)
      const t = (p - 76) / 24; // 0..1
      const outerX = 1130 + t * 355; // Top & bottom sweep past the right coast
      const pocketLeftX = redCap.x - 125 + t * 235; // Center smoothly closes around Саня
      x = outerX - centerBell * (outerX - pocketLeftX);
    }

    return {
      x: Number(clamp(x, 110, 1500).toFixed(1)),
      y
    };
  });
}

/**
 * Evaluates smooth Catmull-Rom spline X at a given Y coordinate for area calculation.
 */
function sampleFrontlineXAtY(points: FrontlinePoint[], targetY: number): number {
  if (points.length === 0) return 350;
  if (targetY <= points[0].y) return points[0].x;
  if (targetY >= points[points.length - 1].y) return points[points.length - 1].x;

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (targetY >= p1.y && targetY <= p2.y) {
      const span = p2.y - p1.y || 1;
      const t = (targetY - p1.y) / span;
      const p0 = points[Math.max(0, i - 1)];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      // Catmull-Rom 1D interpolation for smooth rounded curve
      const t2 = t * t;
      const t3 = t2 * t;
      return (
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3)
      );
    }
  }
  return points[0].x;
}

/**
 * Computes true Blue territory percentage (0..100) inside the Burger landmass.
 */
export function computeBurgerControlPercent(points: FrontlinePoint[]): number {
  let blueWidthSum = 0;
  for (const row of BURGER_SCANLINES) {
    const fx = sampleFrontlineXAtY(points, row.y);
    const blueW = clamp(fx - row.leftX, 0, row.width);
    blueWidthSum += blueW;
  }
  const pct = (blueWidthSum / (TOTAL_BURGER_AREA_WIDTH || 1)) * 100;
  return Math.round(clamp(pct, 0, 100));
}

export interface FrontlinePaths {
  frontlinePath: string;
  bluePath: string;
  redPath: string;
}

/**
 * Builds ultra-smooth rounded Cubic Bezier (Catmull-Rom) paths with zero sharp corners.
 */
export function buildRoundedFrontlinePaths(
  points: FrontlinePoint[]
): FrontlinePaths {
  if (points.length < 2) {
    return { frontlinePath: '', bluePath: '', redPath: '' };
  }

  let curveCommands = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let bezierOnly = '';

  const n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    bezierOnly += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
      1
    )} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  curveCommands += bezierOnly;

  const first = points[0];
  const last = points[n - 1];

  const bluePath = `M -120 ${first.y.toFixed(1)} L ${first.x.toFixed(
    1
  )} ${first.y.toFixed(1)}${bezierOnly} L -120 ${last.y.toFixed(1)} Z`;

  const redPath = `M 1720 ${first.y.toFixed(1)} L ${first.x.toFixed(
    1
  )} ${first.y.toFixed(1)}${bezierOnly} L 1720 ${last.y.toFixed(1)} Z`;

  return {
    frontlinePath: curveCommands,
    bluePath,
    redPath
  };
}

export function interpolateFrontlinePoints(
  from: FrontlinePoint[],
  to: FrontlinePoint[],
  t: number
): FrontlinePoint[] {
  const safeT = clamp(t, 0, 1);
  return to.map((targetPt, idx) => {
    const startPt = from[idx] ?? targetPt;
    return {
      x: startPt.x + (targetPt.x - startPt.x) * safeT,
      y: startPt.y + (targetPt.y - startPt.y) * safeT
    };
  });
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