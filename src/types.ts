export type Faction = 'blue' | 'red';

export type EditorTool = 'select' | 'arrow-blue' | 'arrow-red';

export type AppMode = 'editor' | 'play';

export interface General {
  id: string;
  name: string;
  avatarUrl: string;
  x: number; // 0..1600 SVG space
  y: number; // 0..900 SVG space
  faction: Faction;
}

export interface TacticalArrow {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  faction: Faction;
}

export interface SceneStep {
  id: string;
  date: string;
  description: string;
  frontlinePercent: number; // 0..100 (Blue control %)
  generals: General[];
  arrows: TacticalArrow[];
  durationSec: number; // Playback duration for this step
}

export interface ChronicleProject {
  version: number;
  title: string;
  steps: SceneStep[];
}