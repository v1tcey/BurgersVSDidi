import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform
} from 'framer-motion';
import { Maximize2, Move, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  AppMode,
  EditorTool,
  FrontlinePoint,
  General,
  TacticalArrow
} from '../types';
import {
  BURGER_CONTINENT_PATH,
  BURGER_LAYER_LINES,
  BURGER_SESAME_NODES,
  CAPITALS
} from '../utils/burgerMap';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  buildArrowGeometry,
  buildRoundedFrontlinePaths,
  generateId,
  interpolateFrontlinePoints
} from '../utils/frontline';

interface TacticalMapProps {
  mode: AppMode;
  activeTool: EditorTool;
  frontlinePercent: number;
  frontlinePoints: FrontlinePoint[];
  generals: General[];
  arrows: TacticalArrow[];
  transitionDuration: number;
  onChangeFrontlinePoints: (points: FrontlinePoint[]) => void;
  onMoveGeneral: (id: string, x: number, y: number) => void;
  onDeleteGeneral: (id: string) => void;
  onAddArrow: (arrow: TacticalArrow) => void;
  onDeleteArrow: (id: string) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

export const TacticalMap: React.FC<TacticalMapProps> = ({
  mode,
  activeTool,
  frontlinePercent,
  frontlinePoints,
  generals,
  arrows,
  transitionDuration,
  onChangeFrontlinePoints,
  onMoveGeneral,
  onDeleteGeneral,
  onAddArrow,
  onDeleteArrow
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Camera Zoom & Pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  // Drag states
  const [draggingGeneralId, setDraggingGeneralId] = useState<string | null>(
    null
  );
  const [draggingFrontIdx, setDraggingFrontIdx] = useState<number | null>(null);
  const [draftArrow, setDraftArrow] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    faction: 'blue' | 'red';
  } | null>(null);

  // Reset camera cleanly when entering Play Mode for OBS capture
  useEffect(() => {
    if (mode === 'play') {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  }, [mode]);

  // Smooth interpolation between previous & target frontline points using MotionValue
  const prevPointsRef = useRef<FrontlinePoint[]>(frontlinePoints);
  const targetPointsRef = useRef<FrontlinePoint[]>(frontlinePoints);
  const morphMV = useMotionValue(1);

  useEffect(() => {
    const isDirectDrag = draggingFrontIdx !== null;
    if (isDirectDrag || transitionDuration <= 0.05) {
      prevPointsRef.current = frontlinePoints;
      targetPointsRef.current = frontlinePoints;
      morphMV.set(1);
      return;
    }

    const currentSnapshot = interpolateFrontlinePoints(
      prevPointsRef.current,
      targetPointsRef.current,
      morphMV.get()
    );
    prevPointsRef.current = currentSnapshot;
    targetPointsRef.current = frontlinePoints;
    morphMV.set(0);

    const controls = animate(morphMV, 1, {
      duration: transitionDuration,
      ease: [0.22, 1, 0.36, 1]
    });
    return () => controls.stop();
  }, [frontlinePoints, transitionDuration, draggingFrontIdx, morphMV]);

  const bluePathMV = useTransform(morphMV, (t) => {
    const pts = interpolateFrontlinePoints(
      prevPointsRef.current,
      targetPointsRef.current,
      t
    );
    return buildRoundedFrontlinePaths(pts).bluePath;
  });

  const redPathMV = useTransform(morphMV, (t) => {
    const pts = interpolateFrontlinePoints(
      prevPointsRef.current,
      targetPointsRef.current,
      t
    );
    return buildRoundedFrontlinePaths(pts).redPath;
  });

  const frontlinePathMV = useTransform(morphMV, (t) => {
    const pts = interpolateFrontlinePoints(
      prevPointsRef.current,
      targetPointsRef.current,
      t
    );
    return buildRoundedFrontlinePaths(pts).frontlinePath;
  });

  // Clamp pan so map doesn't fly off screen completely
  const clampPan = useCallback((nx: number, ny: number, z: number) => {
    const vp = viewportRef.current;
    if (!vp) return { x: nx, y: ny };
    const maxOffsetX = (vp.clientWidth * (z - 1)) / 2 + 220;
    const maxOffsetY = (vp.clientHeight * (z - 1)) / 2 + 160;
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nx)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, ny))
    };
  }, []);

  // Mouse wheel zoom centered around cursor
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const vp = viewportRef.current;
    if (!vp) return;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    const nextZoom = Math.max(
      MIN_ZOOM,
      Math.min(MAX_ZOOM, Number((zoom * zoomFactor).toFixed(2)))
    );
    if (nextZoom === zoom) return;

    if (nextZoom <= 1.02) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }

    const rect = vp.getBoundingClientRect();
    const cursorX = e.clientX - (rect.left + rect.width / 2);
    const cursorY = e.clientY - (rect.top + rect.height / 2);

    const ratio = nextZoom / zoom;
    const nextPanX = cursorX - (cursorX - pan.x) * ratio;
    const nextPanY = cursorY - (cursorY - pan.y) * ratio;

    setZoom(nextZoom);
    setPan(clampPan(nextPanX, nextPanY, nextZoom));
  };

  const adjustZoomButton = (delta: number) => {
    const nextZoom = Math.max(
      MIN_ZOOM,
      Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2)))
    );
    if (nextZoom <= 1) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else {
      setZoom(nextZoom);
      setPan((p) => clampPan(p.x, p.y, nextZoom));
    }
  };

  const resetCamera = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Start Panning (Right-click, Middle-click, or Pan tool)
  const startPan = (clientX: number, clientY: number) => {
    setIsPanning(true);
    const startX = clientX;
    const startY = clientY;
    const initPan = { ...pan };

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      setPan(clampPan(initPan.x + dx, initPan.y + dy, zoom));
    };

    const onUp = () => {
      setIsPanning(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Convert client pointer position to 1600x900 SVG coordinates (automatically respects pan & zoom!)
  const clientToMapCoords = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 800, y: 450 };
    }
    const rawX = ((clientX - rect.left) / rect.width) * MAP_WIDTH;
    const rawY = ((clientY - rect.top) / rect.height) * MAP_HEIGHT;
    return {
      x: Math.max(30, Math.min(MAP_WIDTH - 30, Math.round(rawX))),
      y: Math.max(30, Math.min(MAP_HEIGHT - 30, Math.round(rawY)))
    };
  };

  // Dragging individual Frontline Control Handles (or Shift+Drag whole frontline)
  const handleFrontlineHandleDown = (
    e: React.PointerEvent,
    pointIdx: number
  ) => {
    if (mode !== 'editor' || activeTool !== 'select') return;
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();

    setDraggingFrontIdx(pointIdx);
    const startCoords = clientToMapCoords(e.clientX, e.clientY);
    const initialSnapshot = frontlinePoints.map((pt) => ({ ...pt }));

    const onMove = (ev: PointerEvent) => {
      const current = clientToMapCoords(ev.clientX, ev.clientY);
      const dx = current.x - startCoords.x;

      if (ev.shiftKey) {
        // Shift + Drag moves the entire rounded frontline left/right together
        const shifted = initialSnapshot.map((pt) => ({
          x: Math.max(110, Math.min(1500, Math.round(pt.x + dx))),
          y: pt.y
        }));
        onChangeFrontlinePoints(shifted);
      } else {
        // Smoothly pull the dragged point & softly influence immediate neighbors for fluid curve
        const updated = initialSnapshot.map((pt, idx) => {
          const dist = Math.abs(idx - pointIdx);
          if (dist === 0) {
            return {
              x: Math.max(110, Math.min(1500, Math.round(current.x))),
              y: pt.y
            };
          }
          if (dist === 1) {
            return {
              x: Math.max(110, Math.min(1500, Math.round(pt.x + dx * 0.45))),
              y: pt.y
            };
          }
          if (dist === 2) {
            return {
              x: Math.max(110, Math.min(1500, Math.round(pt.x + dx * 0.15))),
              y: pt.y
            };
          }
          return pt;
        });
        onChangeFrontlinePoints(updated);
      }
    };

    const onUp = () => {
      setDraggingFrontIdx(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Dragging Generals
  const handleGeneralPointerDown = (
    e: React.PointerEvent,
    generalId: string
  ) => {
    if (mode !== 'editor' || activeTool !== 'select' || e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setDraggingGeneralId(generalId);

    const handleMove = (ev: PointerEvent) => {
      const { x, y } = clientToMapCoords(ev.clientX, ev.clientY);
      onMoveGeneral(generalId, x, y);
    };

    const handleUp = () => {
      setDraggingGeneralId(null);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  // Stage pointer handler: Pan or Draw Arrows
  const handleStagePointerDown = (e: React.PointerEvent) => {
    // Middle-click, Right-click, or Pan tool always pans the 16:9 map
    if (
      e.button === 1 ||
      e.button === 2 ||
      activeTool === 'pan' ||
      mode === 'play'
    ) {
      e.preventDefault();
      startPan(e.clientX, e.clientY);
      return;
    }

    if (mode !== 'editor') return;
    if (activeTool !== 'arrow-blue' && activeTool !== 'arrow-red') return;

    const faction = activeTool === 'arrow-blue' ? 'blue' : 'red';
    const { x, y } = clientToMapCoords(e.clientX, e.clientY);
    setDraftArrow({ startX: x, startY: y, endX: x, endY: y, faction });

    const handleMove = (ev: PointerEvent) => {
      const pt = clientToMapCoords(ev.clientX, ev.clientY);
      setDraftArrow((prev) =>
        prev ? { ...prev, endX: pt.x, endY: pt.y } : null
      );
    };

    const handleUp = (ev: PointerEvent) => {
      const pt = clientToMapCoords(ev.clientX, ev.clientY);
      const dist = Math.hypot(pt.x - x, pt.y - y);
      if (dist > 32) {
        onAddArrow({
          id: generateId('arr'),
          startX: x,
          startY: y,
          endX: pt.x,
          endY: pt.y,
          faction
        });
      }
      setDraftArrow(null);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const draftGeometry = useMemo(() => {
    if (!draftArrow) return null;
    return buildArrowGeometry(
      draftArrow.startX,
      draftArrow.startY,
      draftArrow.endX,
      draftArrow.endY
    );
  }, [draftArrow]);

  const isDrawingTool =
    mode === 'editor' &&
    (activeTool === 'arrow-blue' || activeTool === 'arrow-red');

  const cursorClass = isPanning
    ? 'cursor-grabbing'
    : activeTool === 'pan'
    ? 'cursor-grab'
    : isDrawingTool
    ? 'cursor-crosshair'
    : 'cursor-default';

  return (
    <div
      ref={viewportRef}
      onWheel={handleWheel}
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full h-full flex items-center justify-center bg-[#050507] overflow-hidden select-none"
    >
      {/* Zoomed & Panned 16:9 Tactical Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center'
        }}
        className={`relative w-full max-w-full max-h-full aspect-video shadow-[0_0_90px_rgba(0,0,0,0.98)] border border-slate-900/70 overflow-hidden transition-transform ${
          isPanning ? 'duration-0' : 'duration-75'
        } ${cursorClass}`}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="w-full h-full block bg-[#050507]"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Burger Continent Clip */}
            <clipPath id="burgerLandClip">
              <path d={BURGER_CONTINENT_PATH} />
            </clipPath>

            {/* Deep Tactical Gradients */}
            <linearGradient id="blueTerritoryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#05132b" />
              <stop offset="65%" stopColor="#0a254d" />
              <stop offset="100%" stopColor="#11407a" />
            </linearGradient>

            <linearGradient id="redTerritoryGrad" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#17040a" />
              <stop offset="65%" stopColor="#380814" />
              <stop offset="100%" stopColor="#5e0c20" />
            </linearGradient>

            {/* Ocean / Outer Space Grid */}
            <pattern
              id="oceanGrid"
              width="60"
              height="60"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke="#475569"
                strokeOpacity="0.06"
                strokeWidth="1"
              />
            </pattern>

            {/* Fine Translucent Tactical Square Grid Inside Burger */}
            <pattern
              id="tacticalGrid"
              width="45"
              height="45"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 45 0 L 0 0 0 45"
                fill="none"
                stroke="#cbd5e1"
                strokeOpacity="0.085"
                strokeWidth="1"
              />
            </pattern>

            {/* Diagonal Hatching for Dictatorship (Red) Zone */}
            <pattern
              id="redHatch"
              width="16"
              height="16"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="16"
                stroke="#fb7185"
                strokeWidth="1.2"
                strokeOpacity="0.16"
              />
            </pattern>

            {/* Coastal & Map Vignette */}
            <radialGradient id="mapVignette" cx="50%" cy="50%" r="68%">
              <stop offset="55%" stopColor="#050507" stopOpacity="0" />
              <stop offset="100%" stopColor="#020204" stopOpacity="0.78" />
            </radialGradient>

            {/* Neon Frontline Glow Filter */}
            <filter id="frontlineNeon" x="-15%" y="-10%" width="130%" height="120%">
              <feGaussianBlur stdDeviation="5.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* OUTER BLACK OCEAN BACKGROUND */}
          <rect
            x="0"
            y="0"
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            fill="url(#oceanGrid)"
          />

          {/* Subtle Outer Radar Rings around Burger */}
          <g opacity="0.12" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="5 7">
            <ellipse cx="800" cy="450" rx="680" ry="375" />
            <ellipse cx="800" cy="450" rx="745" ry="420" />
          </g>

          {/* Burger Coastal Outer Shadow / Halo */}
          <path
            d={BURGER_CONTINENT_PATH}
            fill="#020305"
            stroke="#334155"
            strokeOpacity="0.45"
            strokeWidth="10"
          />

          {/* TERRITORIES CLIPPED STRICTLY INSIDE BURGER SHAPE */}
          <g clipPath="url(#burgerLandClip)">
            {/* BLUE TERRITORY (Дидиленд / Революция) */}
            <motion.path d={bluePathMV} fill="url(#blueTerritoryGrad)" />

            {/* RED TERRITORY (Мы Бургеры / Диктатура) */}
            <motion.path d={redPathMV} fill="url(#redTerritoryGrad)" />
            <motion.path d={redPathMV} fill="url(#redHatch)" />

            {/* Tactical Square Grid Inside Burger */}
            <rect
              x="0"
              y="0"
              width={MAP_WIDTH}
              height={MAP_HEIGHT}
              fill="url(#tacticalGrid)"
            />

            {/* Subtle Burger Layer Contours (Bun, Lettuce, Cheese, Patty) */}
            <g
              fill="none"
              stroke="#e2e8f0"
              strokeOpacity="0.11"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            >
              {BURGER_LAYER_LINES.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>

            {/* Sesame Seed Landmarks on Upper Bun */}
            <g fill="#f8fafc" fillOpacity="0.09" stroke="#cbd5e1" strokeOpacity="0.18" strokeWidth="1">
              {BURGER_SESAME_NODES.map((seed, i) => (
                <ellipse
                  key={i}
                  cx={seed.x}
                  cy={seed.y}
                  rx={seed.r * 1.45}
                  ry={seed.r * 0.78}
                  transform={`rotate(${seed.rot} ${seed.x} ${seed.y})`}
                />
              ))}
            </g>

            {/* SMOOTH ROUNDED NEON FRONTLINE */}
            <g pointerEvents="none">
              <motion.path
                d={frontlinePathMV}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.22"
                strokeWidth="24"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <motion.path
                d={frontlinePathMV}
                fill="none"
                stroke="#f43f5e"
                strokeOpacity="0.22"
                strokeWidth="13"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <motion.path
                d={frontlinePathMV}
                fill="none"
                stroke="#f8fafc"
                strokeWidth="3.6"
                strokeLinejoin="round"
                strokeLinecap="round"
                filter="url(#frontlineNeon)"
              />
            </g>
          </g>

          {/* Burger Continent Crisp Coastline Border */}
          <path
            d={BURGER_CONTINENT_PATH}
            fill="none"
            stroke="#94a3b8"
            strokeOpacity="0.38"
            strokeWidth="2.5"
            pointerEvents="none"
          />

          {/* TWO CAPITALS: ДИДИЛЕНД & МЫ БУРГЕРЫ */}
          <g pointerEvents="none">
            {CAPITALS.map((cap) => {
              const isBlue = cap.faction === 'blue';
              const accent = isBlue ? '#38bdf8' : '#fb7185';
              return (
                <g key={cap.id} transform={`translate(${cap.x}, ${cap.y})`}>
                  {/* Outer Pulsing Tactical Ring */}
                  <circle
                    r="24"
                    fill={accent}
                    fillOpacity="0.08"
                    stroke={accent}
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                  <circle
                    r="11"
                    fill="#050507"
                    stroke={accent}
                    strokeWidth="2.2"
                  />
                  {/* Star Marker */}
                  <polygon
                    points="0,-6 1.8,-1.8 6.2,-1.8 2.6,1 4,5.5 0,2.8 -4,5.5 -2.6,1 -6.2,-1.8 -1.8,-1.8"
                    fill={accent}
                  />
                  {/* Capital Plate */}
                  <g transform="translate(0, 32)">
                    <rect
                      x="-64"
                      y="-10"
                      width="128"
                      height="21"
                      rx="4"
                      fill="#050507"
                      fillOpacity="0.88"
                      stroke={accent}
                      strokeOpacity="0.5"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="11.5"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                      letterSpacing="1.6"
                    >
                      {cap.name}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>

          {/* Vignette */}
          <rect
            x="0"
            y="0"
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            fill="url(#mapVignette)"
            pointerEvents="none"
          />

          {/* ANIMATED OFFENSIVE ARROWS */}
          <g>
            <AnimatePresence>
              {arrows.map((arrow) => {
                const { path, angle } = buildArrowGeometry(
                  arrow.startX,
                  arrow.startY,
                  arrow.endX,
                  arrow.endY
                );
                const strokeColor =
                  arrow.faction === 'blue' ? '#38bdf8' : '#fb7185';
                const glowColor =
                  arrow.faction === 'blue'
                    ? 'rgba(56, 189, 248, 0.45)'
                    : 'rgba(251, 113, 133, 0.45)';

                return (
                  <motion.g
                    key={arrow.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className={
                      mode === 'editor' && activeTool === 'select'
                        ? 'cursor-pointer'
                        : 'pointer-events-none'
                    }
                    onClick={(e) => {
                      if (mode === 'editor' && activeTool === 'select') {
                        e.stopPropagation();
                        onDeleteArrow(arrow.id);
                      }
                    }}
                  >
                    {mode === 'editor' && (
                      <path
                        d={path}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="24"
                      />
                    )}
                    <motion.path
                      animate={{ d: path }}
                      transition={{
                        duration: transitionDuration,
                        ease: [0.22, 1, 0.36, 1]
                      }}
                      fill="none"
                      stroke={glowColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                    <motion.path
                      animate={{ d: path }}
                      transition={{
                        duration: transitionDuration,
                        ease: [0.22, 1, 0.36, 1]
                      }}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="3.5"
                      strokeDasharray="16 12"
                      strokeLinecap="round"
                      className="animate-dash-march"
                    />
                    <motion.g
                      animate={{
                        x: arrow.endX,
                        y: arrow.endY,
                        rotate: angle
                      }}
                      transition={{
                        duration: transitionDuration,
                        ease: [0.22, 1, 0.36, 1]
                      }}
                    >
                      <polygon
                        points="6,0 -15,-9 -10,0 -15,9"
                        fill={strokeColor}
                        stroke="#050507"
                        strokeWidth="1.2"
                      />
                    </motion.g>
                  </motion.g>
                );
              })}
            </AnimatePresence>

            {/* Live Arrow Drawing Preview */}
            {draftArrow && draftGeometry && (
              <g pointerEvents="none">
                <path
                  d={draftGeometry.path}
                  fill="none"
                  stroke={
                    draftArrow.faction === 'blue' ? '#38bdf8' : '#fb7185'
                  }
                  strokeWidth="3.5"
                  strokeDasharray="14 10"
                  className="animate-dash-march"
                />
                <g
                  transform={`translate(${draftArrow.endX}, ${draftArrow.endY}) rotate(${draftGeometry.angle})`}
                >
                  <polygon
                    points="6,0 -15,-9 -10,0 -15,9"
                    fill={
                      draftArrow.faction === 'blue' ? '#38bdf8' : '#fb7185'
                    }
                  />
                </g>
              </g>
            )}
          </g>

          {/* EDITOR MODE: INTERACTIVE ROUNDED FRONTLINE DRAG HANDLES */}
          {mode === 'editor' && activeTool === 'select' && (
            <g>
              {frontlinePoints.map((pt, idx) => {
                const isCenter = idx === Math.floor(frontlinePoints.length / 2);
                const isDraggingThis = draggingFrontIdx === idx;
                return (
                  <g
                    key={idx}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    onPointerDown={(e) => handleFrontlineHandleDown(e, idx)}
                    className="cursor-ew-resize"
                  >
                    <circle r="18" fill="transparent" />
                    <circle
                      r={isCenter ? 8 : 5.5}
                      fill={isDraggingThis ? '#38bdf8' : '#090b10'}
                      stroke={isCenter ? '#f8fafc' : '#38bdf8'}
                      strokeWidth={isCenter ? 2.5 : 1.8}
                      strokeOpacity={isDraggingThis ? 1 : 0.85}
                    />
                  </g>
                );
              })}
            </g>
          )}
        </svg>

        {/* GENERAL AVATARS LAYER */}
        <div className="absolute inset-0 pointer-events-none">
          <AnimatePresence>
            {generals.map((gen) => {
              const leftPct = `${(gen.x / MAP_WIDTH) * 100}%`;
              const topPct = `${(gen.y / MAP_HEIGHT) * 100}%`;
              const isDragging = draggingGeneralId === gen.id;
              const isBlue = gen.faction === 'blue';

              return (
                <motion.div
                  key={gen.id}
                  initial={{ opacity: 0, scale: 0.6, left: leftPct, top: topPct }}
                  animate={{ opacity: 1, scale: 1, left: leftPct, top: topPct }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={
                    isDragging
                      ? { duration: 0 }
                      : {
                          duration: transitionDuration,
                          ease: [0.22, 1, 0.36, 1]
                        }
                  }
                  onPointerDown={(e) => handleGeneralPointerDown(e, gen.id)}
                  style={{ transform: 'translate(-50%, -50%)' }}
                  className={`absolute group flex flex-col items-center ${
                    mode === 'editor' && activeTool === 'select'
                      ? 'pointer-events-auto cursor-grab active:cursor-grabbing'
                      : 'pointer-events-none'
                  }`}
                >
                  <div
                    className={`relative w-11 h-11 md:w-14 md:h-14 rounded-full p-[2.5px] transition-shadow ${
                      isBlue
                        ? 'bg-gradient-to-br from-sky-300 via-sky-500 to-blue-800 shadow-[0_0_20px_rgba(56,189,248,0.55)]'
                        : 'bg-gradient-to-br from-rose-300 via-rose-500 to-red-900 shadow-[0_0_20px_rgba(244,63,94,0.55)]'
                    } ${isDragging ? 'scale-110 ring-2 ring-white/70' : ''}`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden bg-[#0a0c12]">
                      <img
                        src={gen.avatarUrl}
                        alt={gen.name}
                        draggable={false}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {mode === 'editor' && activeTool === 'select' && (
                      <button
                        type="button"
                        title="Удалить генерала"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteGeneral(gen.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-md border border-[#050507]"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div
                    className={`mt-1.5 px-2 py-0.5 rounded bg-[#050507]/88 backdrop-blur-sm border text-[10px] md:text-[11px] font-mono font-semibold tracking-wide whitespace-nowrap shadow-lg ${
                      isBlue
                        ? 'border-sky-500/40 text-sky-100'
                        : 'border-rose-500/40 text-rose-100'
                    }`}
                  >
                    {gen.name}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Faction Territory Readout inside 16:9 Stage */}
        <div className="pointer-events-none absolute bottom-3 left-4 flex items-center gap-2 opacity-75">
          <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
          <span className="text-[10px] font-mono tracking-[0.18em] text-sky-300 uppercase">
            Дидиленд // {frontlinePercent}%
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-3 right-4 flex items-center gap-2 opacity-75">
          <span className="text-[10px] font-mono tracking-[0.18em] text-rose-300 uppercase">
            {100 - frontlinePercent}% // Мы Бургеры
          </span>
          <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
        </div>
      </div>

      {/* ZOOM & PAN HUD CONTROLS (Visible in Editor Mode, or when zoomed in Play Mode) */}
      {(mode === 'editor' || zoom > 1.02) && (
        <div className="z-20 absolute bottom-4 right-4 flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#090b10]/90 backdrop-blur-md border border-slate-800 shadow-xl">
          <button
            type="button"
            onClick={() => adjustZoomButton(-0.35)}
            title="Отдалить"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 font-mono text-[11px] text-slate-300 min-w-[42px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => adjustZoomButton(0.35)}
            title="Приблизить"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          {(zoom > 1.02 || pan.x !== 0 || pan.y !== 0) && (
            <button
              type="button"
              onClick={resetCamera}
              title="Сбросить камеру (100%)"
              className="ml-0.5 p-1.5 rounded hover:bg-slate-800 text-sky-400 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {mode === 'editor' && (
            <span
              title="Зажмите ПКМ или колёсико, чтобы двигать карту"
              className="hidden sm:flex items-center gap-1 pl-1.5 ml-1 border-l border-slate-800 text-[10px] font-mono text-slate-500"
            >
              <Move className="w-3 h-3" />
              <span>ПКМ</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
};