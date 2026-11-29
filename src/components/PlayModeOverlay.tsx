import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Pause,
  Play
} from 'lucide-react';

interface PlayModeOverlayProps {
  date: string;
  description: string;
  currentIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onExit: () => void;
}

export const PlayModeOverlay: React.FC<PlayModeOverlayProps> = ({
  date,
  description,
  currentIndex,
  totalSteps,
  isPlaying,
  onTogglePlay,
  onPrev,
  onNext,
  onExit
}) => {
  const hasPlateContent = Boolean(date.trim() || description.trim());

  return (
    <>
      {/* TOP CINEMATIC DOCUMENTARY PLATE (shown when date or text is filled) */}
      {hasPlateContent && (
        <div className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex justify-center px-6 pt-5">
          <motion.div
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-4xl rounded-lg bg-[#050507]/82 backdrop-blur-md border border-slate-800/80 shadow-[0_20px_60px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            {/* Thin Glowing Top Accent */}
            <div className="h-[2px] w-full bg-gradient-to-r from-sky-500 via-slate-200 to-rose-500 opacity-75" />

            <div className="px-6 py-3.5 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
              {date.trim() && (
                <div className="shrink-0 flex items-center gap-3 md:border-r md:border-slate-800 md:pr-6">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPlaying
                        ? 'bg-rose-500 animate-pulse shadow-[0_0_10px_#f43f5e]'
                        : 'bg-amber-400'
                    }`}
                  />
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={date}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.35 }}
                      className="font-mono text-sm md:text-base font-bold tracking-[0.14em] text-sky-300"
                    >
                      {date}
                    </motion.span>
                  </AnimatePresence>
                </div>
              )}

              {description.trim() && (
                <div className="flex-1 min-h-[24px] flex items-center">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={description}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                      className="text-sm md:text-[15px] font-medium text-slate-100 leading-relaxed"
                    >
                      {description}
                    </motion.p>
                  </AnimatePresence>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* BOTTOM OBS-CLEAN HOVER-ONLY CONTROLS (100% Invisible until mouse hovers bottom zone) */}
      <div className="fixed bottom-0 left-0 right-0 h-24 z-40 flex items-end justify-center pb-5 group">
        <div className="opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 flex items-center gap-2 px-4 py-2 rounded-full bg-[#090b10]/90 backdrop-blur-md border border-slate-800 shadow-[0_10px_40px_rgba(0,0,0,0.9)]">
          <button
            type="button"
            onClick={onPrev}
            disabled={currentIndex === 0}
            title="Предыдущий шаг"
            className="p-1.5 rounded-full hover:bg-slate-800 disabled:opacity-30 text-slate-200 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            title={isPlaying ? 'Пауза (Space)' : 'Воспроизвести (Space)'}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Пауза</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Пуск</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={currentIndex >= totalSteps - 1}
            title="Следующий шаг"
            className="p-1.5 rounded-full hover:bg-slate-800 disabled:opacity-30 text-slate-200 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="px-2 font-mono text-[11px] text-slate-400">
            {currentIndex + 1} / {totalSteps}
          </span>

          <div className="w-px h-4 bg-slate-800" />

          <button
            type="button"
            onClick={onExit}
            title="Выход из режима кино (Esc)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-rose-950/70 text-rose-300 hover:text-rose-200 text-xs font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Выход</span>
          </button>
        </div>
      </div>
    </>
  );
};