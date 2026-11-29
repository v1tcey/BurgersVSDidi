import { SceneStep } from '../types';
import {
  buildPresetFrontlinePoints,
  computeBurgerControlPercent
} from '../utils/frontline';

// Starting position: ~15% Blue underground on the left (Дидиленд) / ~85% Red (Мы Бургеры)
const initialPoints = buildPresetFrontlinePoints(15);
const initialPercent = computeBurgerControlPercent(initialPoints);

export const DEFAULT_STEPS: SceneStep[] = [
  {
    id: 'step_01',
    date: '',
    description: '',
    frontlinePercent: initialPercent,
    frontlinePoints: initialPoints,
    durationSec: 4,
    generals: [],
    arrows: []
  }
];