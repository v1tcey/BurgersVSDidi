import React from 'react';
import { Trash2 } from 'lucide-react';
import { SceneStep } from '../types';

interface TimelineBarProps {
  steps: SceneStep[];
  activeStepIndex: number;
  onSelectStep: (index: number) => void;
  onDeleteStep: (index: number) => void;
}

export const TimelineBar: React.FC<TimelineBarProps> = ({
  steps,
  activeStepIndex,
  onSelectStep,
  onDeleteStep
}) => {
  return (
    <footer className="z-20 h-24 bg-[#090b10]/95 border-t border-slate-800/80 backdrop-blur-md px-4 py-2 flex items-center gap-3 overflow-x-auto">
      <div className="shrink-0 flex flex-col justify-center pr-3 border-r border-slate-800">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">
          Сцены
        </span>
        <span className="text-sm font-mono font-bold text-slate-200">
          {steps.length} ШАГ.
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {steps.map((step, idx) => {
          const isActive = idx === activeStepIndex;
          return (
            <div
              key={step.id}
              onClick={() => onSelectStep(idx)}
              className={`group relative shrink-0 w-52 h-[70px] rounded-md border p-2 cursor-pointer transition-all flex flex-col justify-between ${
                isActive
                  ? 'bg-slate-900/95 border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                  : 'bg-[#050507]/90 border-slate-800/90 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold text-sky-400">
                  #{idx + 1} // {step.date || 'БЕЗ ДАТЫ'}
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  {step.frontlinePercent}%
                </span>
              </div>

              <p className="text-[11px] text-slate-400 truncate leading-tight">
                {step.description || 'Текст не задан...'}
              </p>

              {/* Mini Frontline Bar */}
              <div className="w-full h-1 rounded-full overflow-hidden bg-rose-600/80 flex">
                <div
                  className="h-full bg-sky-400 transition-all"
                  style={{ width: `${step.frontlinePercent}%` }}
                />
              </div>

              {steps.length > 1 && (
                <button
                  type="button"
                  title="Удалить сцену"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteStep(idx);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center border border-[#050507]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </footer>
  );
};