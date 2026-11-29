import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Download,
  Film,
  Hand,
  MousePointer2,
  Plus,
  RotateCcw,
  Save,
  Upload,
  UserPlus
} from 'lucide-react';
import { EditorTool, Faction } from '../types';
import { BURGERS_VS_DIDI_ROSTER } from '../utils/burgerMap';
import { compressAvatarFile, createPlaceholderAvatar } from '../utils/image';

interface EditorControlsProps {
  date: string;
  description: string;
  frontlinePercent: number;
  durationSec: number;
  activeTool: EditorTool;
  activeStepIndex: number;
  totalSteps: number;
  onChangeDate: (val: string) => void;
  onChangeDescription: (val: string) => void;
  onSlideFrontlinePreset: (percent: number) => void;
  onChangeDuration: (val: number) => void;
  onChangeTool: (tool: EditorTool) => void;
  onAddGeneral: (name: string, avatarUrl: string, faction: Faction) => void;
  onSaveNewStep: () => void;
  onUpdateCurrentStep: () => void;
  onStartPlayMode: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetDemo: () => void;
}

export const EditorControls: React.FC<EditorControlsProps> = ({
  date,
  description,
  frontlinePercent,
  durationSec,
  activeTool,
  activeStepIndex,
  totalSteps,
  onChangeDate,
  onChangeDescription,
  onSlideFrontlinePreset,
  onChangeDuration,
  onChangeTool,
  onAddGeneral,
  onSaveNewStep,
  onUpdateCurrentStep,
  onStartPlayMode,
  onExportJson,
  onImportJson,
  onResetDemo
}) => {
  const [genName, setGenName] = useState('');
  const [genUrl, setGenUrl] = useState('');
  const [genFaction, setGenFaction] = useState<Faction>('blue');
  const [isCompressing, setIsCompressing] = useState(false);

  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const importJsonInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    try {
      const dataUrl = await compressAvatarFile(file, 160);
      setGenUrl(dataUrl);
    } catch {
      // Ignored if invalid image
    } finally {
      setIsCompressing(false);
      e.target.value = '';
    }
  };

  const handleSubmitGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = genName.trim() || 'Командир';
    const finalAvatar =
      genUrl.trim() || createPlaceholderAvatar(cleanName, genFaction);
    onAddGeneral(cleanName, finalAvatar, genFaction);
    setGenName('');
    setGenUrl('');
  };

  return (
    <>
      {/* TOP BAR: Event Date, Text, Save & Play Mode */}
      <header className="z-20 flex flex-wrap items-center gap-3 px-4 py-2.5 bg-[#090b10]/95 border-b border-slate-800/80 backdrop-blur-md">
        <div className="flex items-center gap-2 pr-2 border-r border-slate-800">
          <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse shadow-[0_0_8px_#38bdf8]" />
          <span className="font-mono text-xs font-bold tracking-[0.16em] text-slate-200">
            BurgersVSDidi
          </span>
        </div>

        <div className="flex flex-col">
          <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
            Дата / Время
          </label>
          <input
            type="text"
            value={date}
            onChange={(e) => onChangeDate(e.target.value)}
            placeholder="02.07.25 13:01"
            className="w-36 px-2.5 py-1 rounded bg-[#050507] border border-slate-800 focus:border-sky-500 outline-none font-mono text-xs text-sky-300"
          />
        </div>

        <div className="flex-1 min-w-[240px] flex flex-col">
          <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
            Событие / Текст сцены
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => onChangeDescription(e.target.value)}
            placeholder="Введите текст события для этой сцены..."
            className="w-full px-3 py-1 rounded bg-[#050507] border border-slate-800 focus:border-sky-500 outline-none text-xs text-slate-100"
          />
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={onUpdateCurrentStep}
            title="Перезаписать выбранный шаг"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-sky-400" />
            <span>Обновить #{activeStepIndex + 1}</span>
          </button>

          <button
            type="button"
            onClick={onSaveNewStep}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white shadow-[0_0_16px_rgba(2,132,199,0.4)] transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Сохранить шаг (Сцену)</span>
          </button>

          <button
            type="button"
            onClick={onStartPlayMode}
            disabled={totalSteps === 0}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 disabled:opacity-40 text-xs font-bold tracking-wide text-white shadow-[0_0_20px_rgba(244,63,94,0.45)] transition-all"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Запустить фильм</span>
          </button>
        </div>
      </header>

      {/* FLOATING LEFT TACTICAL PALETTE */}
      <aside className="z-20 absolute left-3 top-20 w-72 max-h-[calc(100vh-190px)] overflow-y-auto rounded-lg bg-[#090b10]/92 backdrop-blur-md border border-slate-800/90 p-3.5 shadow-2xl space-y-3.5">
        {/* Territory Control & Frontline */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Линия фронта
            </span>
            <span className="text-xs font-mono font-bold text-sky-300">
              {frontlinePercent}% / {100 - frontlinePercent}%
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={frontlinePercent}
            onChange={(e) => onSlideFrontlinePreset(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #0284c7 0%, #38bdf8 ${frontlinePercent}%, #f43f5e ${frontlinePercent}%, #881337 100%)`
            }}
            className="w-full tactical-slider rounded-full h-1.5"
          />

          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span className="text-sky-400/80">ДИДИЛЕНД: {frontlinePercent}%</span>
            <span className="text-rose-400/80">МЫ БУРГЕРЫ: {100 - frontlinePercent}%</span>
          </div>

          <p className="text-[10px] text-slate-500 leading-snug">
            Тяните белые/синие точки прямо на границе карты, чтобы округло менять фронт (+ Shift для сдвига всей линии).
          </p>
        </div>

        <div className="h-px bg-slate-800/80" />

        {/* Map Tools */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Инструменты карты
          </span>
          <div className="grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => onChangeTool('select')}
              title="Перетаскивать фронт и генералов"
              className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded border text-[9px] font-medium transition-all ${
                activeTool === 'select'
                  ? 'bg-slate-800 border-sky-400 text-white shadow-[0_0_10px_rgba(56,189,248,0.25)]'
                  : 'bg-[#050507]/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <MousePointer2 className="w-3.5 h-3.5" />
              <span>Курсор</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTool('pan')}
              title="Двигать карту (или зажмите ПКМ)"
              className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded border text-[9px] font-medium transition-all ${
                activeTool === 'pan'
                  ? 'bg-slate-800 border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.25)]'
                  : 'bg-[#050507]/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Двигать</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTool('arrow-blue')}
              title="Рисовать стрелку Синих"
              className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded border text-[9px] font-medium transition-all ${
                activeTool === 'arrow-blue'
                  ? 'bg-sky-950/70 border-sky-400 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.3)]'
                  : 'bg-[#050507]/70 border-slate-800 text-slate-400 hover:text-sky-300'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-sky-400" />
              <span>Синие</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeTool('arrow-red')}
              title="Рисовать стрелку Красных"
              className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded border text-[9px] font-medium transition-all ${
                activeTool === 'arrow-red'
                  ? 'bg-rose-950/70 border-rose-400 text-rose-200 shadow-[0_0_10px_rgba(244,63,94,0.3)]'
                  : 'bg-[#050507]/70 border-slate-800 text-slate-400 hover:text-rose-300'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-400" />
              <span>Красные</span>
            </button>
          </div>
        </div>

        <div className="h-px bg-slate-800/80" />

        {/* Add General + Quick Roster Presets */}
        <form onSubmit={handleSubmitGeneral} className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Участники / Генералы
            </span>
            <div className="flex rounded overflow-hidden border border-slate-800 text-[10px] font-mono">
              <button
                type="button"
                onClick={() => setGenFaction('blue')}
                className={`px-2 py-0.5 ${
                  genFaction === 'blue'
                    ? 'bg-sky-600 text-white'
                    : 'bg-[#050507] text-slate-400'
                }`}
              >
                СИН
              </button>
              <button
                type="button"
                onClick={() => setGenFaction('red')}
                className={`px-2 py-0.5 ${
                  genFaction === 'red'
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#050507] text-slate-400'
                }`}
              >
                КРС
              </button>
            </div>
          </div>

          {/* Quick-fill roster chips */}
          <div className="flex flex-wrap gap-1">
            {BURGERS_VS_DIDI_ROSTER.map((member) => (
              <button
                key={member.name}
                type="button"
                onClick={() => {
                  setGenName(member.name);
                  setGenFaction(member.faction);
                }}
                className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition-colors ${
                  member.faction === 'red'
                    ? 'bg-rose-950/40 border-rose-500/30 text-rose-300 hover:border-rose-400'
                    : 'bg-sky-950/40 border-sky-500/30 text-sky-300 hover:border-sky-400'
                }`}
              >
                {member.name}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={genName}
            onChange={(e) => setGenName(e.target.value)}
            placeholder="Имя участника..."
            className="w-full px-2.5 py-1.5 rounded bg-[#050507] border border-slate-800 focus:border-sky-500 outline-none text-xs text-slate-100"
          />

          <div className="flex gap-1.5">
            <input
              type="text"
              value={genUrl}
              onChange={(e) => setGenUrl(e.target.value)}
              placeholder="URL аватарки (или файл)..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#050507] border border-slate-800 focus:border-sky-500 outline-none text-xs text-slate-200"
            />
            <button
              type="button"
              onClick={() => avatarFileInputRef.current?.click()}
              title="Загрузить аватарку с диска"
              className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <input
              ref={avatarFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          <button
            type="submit"
            disabled={isCompressing}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-sky-400" />
            <span>{isCompressing ? 'Сжатие...' : 'Выставить на карту'}</span>
          </button>
        </form>

        <div className="h-px bg-slate-800/80" />

        {/* Duration & JSON Project Actions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Длительность сцены
            </span>
            <span className="text-xs font-mono text-slate-200">
              {durationSec.toFixed(1)} сек
            </span>
          </div>
          <input
            type="range"
            min={1.5}
            max={10}
            step={0.5}
            value={durationSec}
            onChange={(e) => onChangeDuration(Number(e.target.value))}
            className="w-full tactical-slider bg-slate-800 rounded-full h-1.5"
          />

          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-[#050507] hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-slate-300"
            >
              <Download className="w-3 h-3 text-sky-400" />
              <span>Экспорт</span>
            </button>

            <button
              type="button"
              onClick={() => importJsonInputRef.current?.click()}
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-[#050507] hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-slate-300"
            >
              <Upload className="w-3 h-3 text-emerald-400" />
              <span>Импорт</span>
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              title="Сбросить к стартовой карте (85% / 15%)"
              className="flex items-center justify-center gap-1 py-1.5 rounded bg-[#050507] hover:bg-rose-950/50 border border-slate-800 text-[10px] font-mono text-slate-400 hover:text-rose-300"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Сброс</span>
            </button>
          </div>

          <input
            ref={importJsonInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>
      </aside>
    </>
  );
};