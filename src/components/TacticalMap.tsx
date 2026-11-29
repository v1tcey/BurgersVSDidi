import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform
} from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { AppMode, EditorTool, General, TacticalArrow } from '../types';
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  buildArrowGeometry,
  buildFrontlineGeometry,
  generateId
} from '../utils/frontline';

interface TacticalMapProps {
  mode: AppMode;
  activeTool: EditorTool;
  frontlinePercent: number;
  generals: General[];
  arrows: TacticalArrow[];
  transitionDuration: number;
  onMoveGeneral: (id: string, x: number, y: number) => void;
  onDeleteGeneral: (id: string) => void;
  onAddArrow: (arrow: TacticalArrow) => void;
  onDeleteArrow: (id: string) => void;
}

const TACTICAL_CITIES = [
  { x: 195, y: 210, name: 'СЕКТОР АЛЬФА', side: 'blue' },
  { x: 260, y: 710, name: 'ПОРТ СВОБОДЫ', side: 'blue' },
  { x: 540, y: 445, name: 'ПЕРЕВАЛ-4', side: 'neutral' },
  { x: 845, y: 240, name: 'ВЫСОТА 302', side: 'neutral' },
  { x: 1030, y: 520, name: 'УЗЕЛ ЗАРЯ', side: 'neutral' },
  { x: 1365, y: 245, name: 'ЦИТАДЕЛЬ', side: 'red' },
  { x: 1310, y: 725, name: 'БАСТИОН-9', side: 'red' }
] as const;

export const TacticalMap: React.FC<TacticalMapProps> = ({
  mode,
  activeTool,
  frontlinePercent,
  generals,
  arrows,
  transitionDuration,
  onMoveGeneral,
  onDeleteGeneral,
  onAddArrow,
  onDeleteArrow
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [draggingGeneralId, setDraggingGeneralId] = useState<string | null>(
    null
  );
  const [draftArrow, setDraftArrow] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    faction: 'blue' | 'red';
  } | null>(null);

  // Smooth GPU-friendly MotionValue driving SVG frontline without React re-renders
  const frontlineMV = useMotionValue(frontlinePercent);

  useEffect(() => {
    const controls = animate(frontlineMV, frontlinePercent, {
      duration: transitionDuration,
      ease: [0.22, 1, 0.36, 1]
    });
    return () => controls.stop();
  }, [frontlinePercent, transitionDuration, frontlineMV]);

  const bluePathMV = useTransform(
    frontlineMV,
    (pct) => buildFrontlineGeometry(pct).bluePath
  );
  const redPathMV = useTransform(
    frontlineMV,
    (pct) => buildFrontlineGeometry(pct).redPath
  );
  const frontlinePathMV = useTransform(
    frontlineMV,
    (pct) => buildFrontlineGeometry(pct).frontlinePath
  );

  // Convert client pointer position to normalized 1600x900 SVG coordinates
  const clientToMapCoords = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 800, y: 450 };
    }
    const rawX = ((clientX - rect.left) / rect.width) * MAP_WIDTH;
    const rawY = ((clientY - rect.top) / rect.height) * MAP_HEIGHT;
    return {
      x: Math.max(24, Math.min(MAP_WIDTH - 24, Math.round(rawX))),
      y: Math.max(24, Math.min(MAP_HEIGHT - 24, Math.round(rawY)))
    };
  };

  // Dragging Generals
  const handleGeneralPointerDown = (
    e: React.PointerEvent,
    generalId: string
  ) => {
    if (mode !== 'editor' || activeTool !== 'select') return;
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

  // Drawing Offensive Arrows
  const handleStagePointerDown = (e: React.PointerEvent) => {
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

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#050507] overflow-hidden select-none">
      {/* 16:9 Tactical Map Stage (scales identically in Editor & Play Mode / OBS) */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        className={`relative w-full max-w-full max-h-full aspect-video shadow-[0_0_80px_rgba(0,0,0,0.95)] border border-slate-900/80 overflow-hidden ${
          isDrawingTool ? 'cursor-crosshair' : 'cursor-default'
        }`}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="w-full h-full block bg-[#050507]"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Deep Tactical Gradients */}
            <linearGradient id="blueTerritoryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#040b18" />
              <stop offset="65%" stopColor="#081a36" />
              <stop offset="100%" stopColor="#0d315c" />
            </linearGradient>

            <linearGradient id="redTerritoryGrad" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#120408" />
              <stop offset="65%" stopColor="#2a0710" />
              <stop offset="100%" stopColor="#4c0918" />
            </linearGradient>

            {/* Fine Translucent Tactical Square Grid */}
            <pattern
              id="tacticalGrid"
              width="50"
              height="50"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 50 0 L 0 0 0 50"
                fill="none"
                stroke="#94a3b8"
                strokeOpacity="0.08"
                strokeWidth="1"
              />
              <path
                d="M 25 0 L 25 50 M 0 25 L 50 25"
                fill="none"
                stroke="#94a3b8"
                strokeOpacity="0.025"
                strokeWidth="0.75"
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
                strokeOpacity="0.14"
              />
            </pattern>

            {/* Subtle Topographic / Radar Vignette */}
            <radialGradient id="mapVignette" cx="50%" cy="50%" r="70%">
              <stop offset="55%" stopColor="#050507" stopOpacity="0" />
              <stop offset="100%" stopColor="#020204" stopOpacity="0.72" />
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

          {/* BLUE TERRITORY (Democracy / Revolution) */}
          <motion.path d={bluePathMV} fill="url(#blueTerritoryGrad)" />

          {/* RED TERRITORY (Dictatorship) */}
          <motion.path d={redPathMV} fill="url(#redTerritoryGrad)" />
          <motion.path d={redPathMV} fill="url(#redHatch)" />

          {/* Universal Tactical Square Grid over both zones */}
          <rect
            x="0"
            y="0"
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            fill="url(#tacticalGrid)"
          />

          {/* Subtle Topographic Sector Rings */}
          <g opacity="0.12" fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="4 6">
            <circle cx="800" cy="450" r="210" />
            <circle cx="800" cy="450" r="390" />
            <circle cx="800" cy="450" r="590" />
          </g>

          {/* Tactical Landmarks / Sectors */}
          <g>
            {TACTICAL_CITIES.map((city) => (
              <g key={city.name} transform={`translate(${city.x}, ${city.y})`}>
                <circle
                  r="4"
                  fill={
                    city.side === 'blue'
                      ? '#38bdf8'
                      : city.side === 'red'
                      ? '#f43f5e'
                      : '#94a3b8'
                  }
                  fillOpacity="0.75"
                />
                <circle
                  r="11"
                  fill="none"
                  stroke={
                    city.side === 'blue'
                      ? '#38bdf8'
                      : city.side === 'red'
                      ? '#f43f5e'
                      : '#94a3b8'
                  }
                  strokeOpacity="0.28"
                  strokeWidth="1"
                />
                <text
                  x="15"
                  y="4"
                  fill="#94a3b8"
                  fillOpacity="0.65"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="1.6"
                >
                  {city.name}
                </text>
              </g>
            ))}
          </g>

          {/* Coordinate Frame Labels */}
          <g
            fill="#64748b"
            fillOpacity="0.5"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((col, idx) => (
              <text key={col} x={100 + idx * 200} y={24}>
                SEC-{col}
              </text>
            ))}
            {['01', '02', '03', '04'].map((row, idx) => (
              <text key={row} x={16} y={120 + idx * 220}>
                {row}°N
              </text>
            ))}
          </g>

          {/* LIVE NEON FRONTLINE */}
          <g pointerEvents="none">
            {/* Wide atmospheric halo */}
            <motion.path
              d={frontlinePathMV}
              fill="none"
              stroke="#38bdf8"
              strokeOpacity="0.16"
              strokeWidth="22"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <motion.path
              d={frontlinePathMV}
              fill="none"
              stroke="#f43f5e"
              strokeOpacity="0.18"
              strokeWidth="12"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* Bright glowing core */}
            <motion.path
              d={frontlinePathMV}
              fill="none"
              stroke="#f8fafc"
              strokeWidth="3.2"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter="url(#frontlineNeon)"
            />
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
                        ? 'cursor-pointer group'
                        : 'pointer-events-none'
                    }
                    onClick={(e) => {
                      if (mode === 'editor' && activeTool === 'select') {
                        e.stopPropagation();
                        onDeleteArrow(arrow.id);
                      }
                    }}
                  >
                    {/* Invisible thicker hit area in editor mode */}
                    {mode === 'editor' && (
                      <path
                        d={path}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="22"
                      />
                    )}
                    {/* Outer Glow */}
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
                    {/* Animated Marching Dashed Line */}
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
                    {/* Arrowhead */}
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
        </svg>

        {/* GENERAL AVATARS LAYER (Synchronized % coordinates over 16:9 stage) */}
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
                  {/* Circular Tactical Portrait */}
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

                    {/* Delete Badge on Hover in Editor Mode */}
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

                  {/* Tactical Nameplate */}
                  <div
                    className={`mt-1.5 px-2 py-0.5 rounded bg-[#050507]/85 backdrop-blur-sm border text-[10px] md:text-[11px] font-mono font-semibold tracking-wide whitespace-nowrap shadow-lg ${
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

        {/* Subtle Faction Watermarks inside Map Corners */}
        <div className="pointer-events-none absolute bottom-3 left-4 flex items-center gap-2 opacity-60">
          <span className="w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
          <span className="text-[10px] font-mono tracking-[0.2em] text-sky-300 uppercase">
            Демократия // {frontlinePercent.toFixed(0)}%
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-3 right-4 flex items-center gap-2 opacity-60">
          <span className="text-[10px] font-mono tracking-[0.2em] text-rose-300 uppercase">
            {(100 - frontlinePercent).toFixed(0)}% // Диктатура
          </span>
          <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
        </div>
      </div>
    </div>
  );
};