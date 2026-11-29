import { useCallback, useEffect, useState } from 'react';
import { TacticalMap } from './components/TacticalMap';
import { EditorControls } from './components/EditorControls';
import { TimelineBar } from './components/TimelineBar';
import { PlayModeOverlay } from './components/PlayModeOverlay';
import { DEFAULT_STEPS } from './data/defaultScenes';
import {
  AppMode,
  ChronicleProject,
  EditorTool,
  Faction,
  FrontlinePoint,
  General,
  SceneStep,
  TacticalArrow
} from './types';
import {
  buildPresetFrontlinePoints,
  computeBurgerControlPercent,
  generateId
} from './utils/frontline';

const STORAGE_KEY = 'burgers_vs_didi_chronicle_v1';

function normalizeStep(step: Partial<SceneStep>): SceneStep {
  const fallbackPct =
    typeof step.frontlinePercent === 'number' ? step.frontlinePercent : 15;
  const points =
    Array.isArray(step.frontlinePoints) && step.frontlinePoints.length >= 2
      ? step.frontlinePoints
      : buildPresetFrontlinePoints(fallbackPct);

  return {
    id: step.id || generateId('step'),
    date: typeof step.date === 'string' ? step.date : '',
    description: typeof step.description === 'string' ? step.description : '',
    frontlinePoints: points,
    frontlinePercent: computeBurgerControlPercent(points),
    generals: Array.isArray(step.generals) ? step.generals : [],
    arrows: Array.isArray(step.arrows) ? step.arrows : [],
    durationSec: typeof step.durationSec === 'number' ? step.durationSec : 4
  };
}

function loadInitialSteps(): SceneStep[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STEPS;
    const parsed = JSON.parse(raw) as Partial<ChronicleProject>;
    if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
      return parsed.steps.map(normalizeStep);
    }
  } catch {
    // Fallback to default clean BurgersVSDidi start
  }
  return DEFAULT_STEPS;
}

export function App() {
  const [steps, setSteps] = useState<SceneStep[]>(loadInitialSteps);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const initialStep = steps[0] ?? DEFAULT_STEPS[0];
  const [draftDate, setDraftDate] = useState(initialStep.date);
  const [draftDescription, setDraftDescription] = useState(
    initialStep.description
  );
  const [draftPoints, setDraftPoints] = useState<FrontlinePoint[]>(
    initialStep.frontlinePoints
  );
  const [draftFrontlinePercent, setDraftFrontlinePercent] = useState(
    initialStep.frontlinePercent
  );
  const [draftGenerals, setDraftGenerals] = useState<General[]>(
    initialStep.generals
  );
  const [draftArrows, setDraftArrows] = useState<TacticalArrow[]>(
    initialStep.arrows
  );
  const [draftDuration, setDraftDuration] = useState(initialStep.durationSec);

  const [mode, setMode] = useState<AppMode>('editor');
  const [activeTool, setActiveTool] = useState<EditorTool>('select');

  // Play Mode State
  const [playIndex, setPlayIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Auto-save to localStorage
  useEffect(() => {
    try {
      const payload: ChronicleProject = {
        version: 2,
        title: 'BurgersVSDidi',
        steps
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota exceeded silently
    }
  }, [steps]);

  const loadStepIntoDraft = useCallback((step: SceneStep) => {
    setDraftDate(step.date);
    setDraftDescription(step.description);
    setDraftPoints(step.frontlinePoints.map((pt) => ({ ...pt })));
    setDraftFrontlinePercent(step.frontlinePercent);
    setDraftGenerals(step.generals.map((g) => ({ ...g })));
    setDraftArrows(step.arrows.map((a) => ({ ...a })));
    setDraftDuration(step.durationSec || 4);
  }, []);

  const handleSelectStep = useCallback(
    (index: number) => {
      const target = steps[index];
      if (!target) return;
      setActiveStepIndex(index);
      loadStepIntoDraft(target);
    },
    [steps, loadStepIntoDraft]
  );

  // Direct frontline dragging on the map -> automatically updates real % area
  const handleChangeFrontlinePoints = useCallback((points: FrontlinePoint[]) => {
    setDraftPoints(points);
    setDraftFrontlinePercent(computeBurgerControlPercent(points));
  }, []);

  // Slider movement -> generates smooth rounded frontline curve matching target %
  const handleSlideFrontlinePreset = useCallback((percent: number) => {
    const pts = buildPresetFrontlinePoints(percent);
    setDraftPoints(pts);
    setDraftFrontlinePercent(computeBurgerControlPercent(pts));
  }, []);

  // Save current editor canvas as a brand new Scene Step
  const handleSaveNewStep = useCallback(() => {
    const newStep: SceneStep = {
      id: generateId('step'),
      date: draftDate,
      description: draftDescription,
      frontlinePercent: draftFrontlinePercent,
      frontlinePoints: draftPoints.map((pt) => ({ ...pt })),
      generals: draftGenerals.map((g) => ({ ...g })),
      arrows: draftArrows.map((a) => ({ ...a })),
      durationSec: draftDuration
    };
    setSteps((prev) => {
      const next = [...prev, newStep];
      setActiveStepIndex(next.length - 1);
      return next;
    });
  }, [
    draftDate,
    draftDescription,
    draftFrontlinePercent,
    draftPoints,
    draftGenerals,
    draftArrows,
    draftDuration
  ]);

  // Update currently selected scene
  const handleUpdateCurrentStep = useCallback(() => {
    setSteps((prev) =>
      prev.map((step, idx) =>
        idx === activeStepIndex
          ? {
              ...step,
              date: draftDate,
              description: draftDescription,
              frontlinePercent: draftFrontlinePercent,
              frontlinePoints: draftPoints.map((pt) => ({ ...pt })),
              generals: draftGenerals.map((g) => ({ ...g })),
              arrows: draftArrows.map((a) => ({ ...a })),
              durationSec: draftDuration
            }
          : step
      )
    );
  }, [
    activeStepIndex,
    draftDate,
    draftDescription,
    draftFrontlinePercent,
    draftPoints,
    draftGenerals,
    draftArrows,
    draftDuration
  ]);

  const handleDeleteStep = useCallback(
    (index: number) => {
      if (steps.length <= 1) return;
      const nextSteps = steps.filter((_, idx) => idx !== index);
      const nextActive = Math.min(activeStepIndex, nextSteps.length - 1);
      setSteps(nextSteps);
      setActiveStepIndex(nextActive);
      loadStepIntoDraft(nextSteps[nextActive]);
    },
    [steps, activeStepIndex, loadStepIntoDraft]
  );

  // Map element handlers
  const handleMoveGeneral = useCallback((id: string, x: number, y: number) => {
    setDraftGenerals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, x, y } : g))
    );
  }, []);

  const handleAddGeneral = useCallback(
    (name: string, avatarUrl: string, faction: Faction) => {
      // Spawn near their respective capital side inside the Burger
      const spawnX = faction === 'blue' ? 295 : 1150;
      const spawnY = 390 + Math.round(Math.random() * 140);
      const newGen: General = {
        id: generateId('gen'),
        name,
        avatarUrl,
        x: spawnX,
        y: spawnY,
        faction
      };
      setDraftGenerals((prev) => [...prev, newGen]);
      setActiveTool('select');
    },
    []
  );

  const handleDeleteGeneral = useCallback((id: string) => {
    setDraftGenerals((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const handleAddArrow = useCallback((arrow: TacticalArrow) => {
    setDraftArrows((prev) => [...prev, arrow]);
  }, []);

  const handleDeleteArrow = useCallback((id: string) => {
    setDraftArrows((prev) => prev.filter((a) => a.id !== id));
  }, []);

  // JSON Export & Import
  const handleExportJson = useCallback(() => {
    const project: ChronicleProject = {
      version: 2,
      title: 'BurgersVSDidi',
      steps
    };
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `burgers-vs-didi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [steps]);

  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as Partial<ChronicleProject>;
          if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
            const normalized = parsed.steps.map(normalizeStep);
            setSteps(normalized);
            setActiveStepIndex(0);
            loadStepIntoDraft(normalized[0]);
          }
        } catch {
          alert('Некорректный формат JSON-файла.');
        }
      };
      reader.readAsText(file);
    },
    [loadStepIntoDraft]
  );

  const handleResetDemo = useCallback(() => {
    setSteps(DEFAULT_STEPS);
    setActiveStepIndex(0);
    loadStepIntoDraft(DEFAULT_STEPS[0]);
  }, [loadStepIntoDraft]);

  // Play Mode Controls
  const startPlayMode = useCallback(() => {
    if (steps.length === 0) return;
    setPlayIndex(0);
    setMode('play');
    setIsPlaying(true);
  }, [steps.length]);

  const exitPlayMode = useCallback(() => {
    setIsPlaying(false);
    setMode('editor');
  }, []);

  useEffect(() => {
    if (mode !== 'play' || !isPlaying) return;
    if (playIndex >= steps.length - 1) {
      const stopTimer = setTimeout(() => setIsPlaying(false), 1200);
      return () => clearTimeout(stopTimer);
    }

    const currentDurationMs = (steps[playIndex]?.durationSec || 4) * 1000;
    const timer = setTimeout(() => {
      setPlayIndex((prev) => Math.min(prev + 1, steps.length - 1));
    }, currentDurationMs);

    return () => clearTimeout(timer);
  }, [mode, isPlaying, playIndex, steps]);

  useEffect(() => {
    if (mode !== 'play') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        exitPlayMode();
      } else if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => {
          if (!p && playIndex >= steps.length - 1) {
            setPlayIndex(0);
          }
          return !p;
        });
      } else if (e.code === 'ArrowRight') {
        setIsPlaying(false);
        setPlayIndex((p) => Math.min(p + 1, steps.length - 1));
      } else if (e.code === 'ArrowLeft') {
        setIsPlaying(false);
        setPlayIndex((p) => Math.max(p - 1, 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, exitPlayMode, playIndex, steps.length]);

  const activePlayStep = steps[playIndex] ?? steps[0];
  const mapFrontlinePercent =
    mode === 'play' ? activePlayStep.frontlinePercent : draftFrontlinePercent;
  const mapFrontlinePoints =
    mode === 'play' ? activePlayStep.frontlinePoints : draftPoints;
  const mapGenerals =
    mode === 'play' ? activePlayStep.generals : draftGenerals;
  const mapArrows = mode === 'play' ? activePlayStep.arrows : draftArrows;
  const mapTransitionDuration =
    mode === 'play'
      ? Math.min(2.6, (activePlayStep.durationSec || 4) * 0.65)
      : 0.25;

  return (
    <div className="relative w-screen h-screen flex flex-col bg-[#050507] overflow-hidden">
      {mode === 'editor' && (
        <EditorControls
          date={draftDate}
          description={draftDescription}
          frontlinePercent={draftFrontlinePercent}
          durationSec={draftDuration}
          activeTool={activeTool}
          activeStepIndex={activeStepIndex}
          totalSteps={steps.length}
          onChangeDate={setDraftDate}
          onChangeDescription={setDraftDescription}
          onSlideFrontlinePreset={handleSlideFrontlinePreset}
          onChangeDuration={setDraftDuration}
          onChangeTool={setActiveTool}
          onAddGeneral={handleAddGeneral}
          onSaveNewStep={handleSaveNewStep}
          onUpdateCurrentStep={handleUpdateCurrentStep}
          onStartPlayMode={startPlayMode}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onResetDemo={handleResetDemo}
        />
      )}

      {/* Main 16:9 Burger Tactical Map Stage */}
      <main className="relative flex-1 min-h-0">
        <TacticalMap
          mode={mode}
          activeTool={activeTool}
          frontlinePercent={mapFrontlinePercent}
          frontlinePoints={mapFrontlinePoints}
          generals={mapGenerals}
          arrows={mapArrows}
          transitionDuration={mapTransitionDuration}
          onChangeFrontlinePoints={handleChangeFrontlinePoints}
          onMoveGeneral={handleMoveGeneral}
          onDeleteGeneral={handleDeleteGeneral}
          onAddArrow={handleAddArrow}
          onDeleteArrow={handleDeleteArrow}
        />
      </main>

      {mode === 'editor' && (
        <TimelineBar
          steps={steps}
          activeStepIndex={activeStepIndex}
          onSelectStep={handleSelectStep}
          onDeleteStep={handleDeleteStep}
        />
      )}

      {mode === 'play' && (
        <PlayModeOverlay
          date={activePlayStep.date}
          description={activePlayStep.description}
          currentIndex={playIndex}
          totalSteps={steps.length}
          isPlaying={isPlaying}
          onTogglePlay={() => {
            if (!isPlaying && playIndex >= steps.length - 1) {
              setPlayIndex(0);
            }
            setIsPlaying((p) => !p);
          }}
          onPrev={() => {
            setIsPlaying(false);
            setPlayIndex((p) => Math.max(0, p - 1));
          }}
          onNext={() => {
            setIsPlaying(false);
            setPlayIndex((p) => Math.min(steps.length - 1, p + 1));
          }}
          onExit={exitPlayMode}
        />
      )}
    </div>
  );
}

export default App;