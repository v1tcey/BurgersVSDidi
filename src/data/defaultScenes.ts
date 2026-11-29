import { SceneStep } from '../types';
import { createPlaceholderAvatar } from '../utils/image';

export const DEFAULT_STEPS: SceneStep[] = [
  {
    id: 'step_01',
    date: '02.07.25 13:01',
    description:
      'Диктатура концентрирует бронетанковые резервы на восточном рубеже. Демократические силы занимают эшелонированную оборону.',
    frontlinePercent: 44,
    durationSec: 4,
    generals: [
      {
        id: 'gen_vanguard',
        name: 'Ген. Вэнгард',
        avatarUrl: createPlaceholderAvatar('Вэнгард', 'blue'),
        x: 420,
        y: 340,
        faction: 'blue'
      },
      {
        id: 'gen_sokolov',
        name: 'Маршал Вектор',
        avatarUrl: createPlaceholderAvatar('Вектор', 'blue'),
        x: 340,
        y: 620,
        faction: 'blue'
      },
      {
        id: 'gen_korshun',
        name: 'Ген. Коршун',
        avatarUrl: createPlaceholderAvatar('Коршун', 'red'),
        x: 980,
        y: 300,
        faction: 'red'
      },
      {
        id: 'gen_moroz',
        name: 'Команд. Молот',
        avatarUrl: createPlaceholderAvatar('Молот', 'red'),
        x: 1090,
        y: 640,
        faction: 'red'
      }
    ],
    arrows: [
      {
        id: 'arr_1',
        startX: 960,
        startY: 310,
        endX: 735,
        endY: 360,
        faction: 'red'
      },
      {
        id: 'arr_2',
        startX: 1055,
        startY: 635,
        endX: 760,
        endY: 575,
        faction: 'red'
      }
    ]
  },
  {
    id: 'step_02',
    date: '03.07.25 04:40',
    description:
      'Ночной прорыв: механизированные колонны диктатуры продавливают центральный сектор, создавая угрозу окружения северной группировки.',
    frontlinePercent: 32,
    durationSec: 4.5,
    generals: [
      {
        id: 'gen_vanguard',
        name: 'Ген. Вэнгард',
        avatarUrl: createPlaceholderAvatar('Вэнгард', 'blue'),
        x: 330,
        y: 310,
        faction: 'blue'
      },
      {
        id: 'gen_sokolov',
        name: 'Маршал Вектор',
        avatarUrl: createPlaceholderAvatar('Вектор', 'blue'),
        x: 390,
        y: 590,
        faction: 'blue'
      },
      {
        id: 'gen_korshun',
        name: 'Ген. Коршун',
        avatarUrl: createPlaceholderAvatar('Коршун', 'red'),
        x: 720,
        y: 355,
        faction: 'red'
      },
      {
        id: 'gen_moroz',
        name: 'Команд. Молот',
        avatarUrl: createPlaceholderAvatar('Молот', 'red'),
        x: 820,
        y: 615,
        faction: 'red'
      }
    ],
    arrows: [
      {
        id: 'arr_1',
        startX: 720,
        startY: 355,
        endX: 540,
        endY: 340,
        faction: 'red'
      },
      {
        id: 'arr_3',
        startX: 390,
        startY: 590,
        endX: 600,
        endY: 470,
        faction: 'blue'
      }
    ]
  },
  {
    id: 'step_03',
    date: '05.07.25 18:15',
    description:
      'Операция «Рассвет»: фланговый контрудар Синих отрезает передовые части противника. Линия фронта стремительно смещается на восток.',
    frontlinePercent: 61,
    durationSec: 5,
    generals: [
      {
        id: 'gen_vanguard',
        name: 'Ген. Вэнгард',
        avatarUrl: createPlaceholderAvatar('Вэнгард', 'blue'),
        x: 760,
        y: 290,
        faction: 'blue'
      },
      {
        id: 'gen_sokolov',
        name: 'Маршал Вектор',
        avatarUrl: createPlaceholderAvatar('Вектор', 'blue'),
        x: 860,
        y: 530,
        faction: 'blue'
      },
      {
        id: 'gen_korshun',
        name: 'Ген. Коршун',
        avatarUrl: createPlaceholderAvatar('Коршун', 'red'),
        x: 1170,
        y: 320,
        faction: 'red'
      },
      {
        id: 'gen_moroz',
        name: 'Команд. Молот',
        avatarUrl: createPlaceholderAvatar('Молот', 'red'),
        x: 1240,
        y: 650,
        faction: 'red'
      }
    ],
    arrows: [
      {
        id: 'arr_3',
        startX: 610,
        startY: 520,
        endX: 985,
        endY: 465,
        faction: 'blue'
      },
      {
        id: 'arr_4',
        startX: 620,
        startY: 285,
        endX: 950,
        endY: 270,
        faction: 'blue'
      }
    ]
  }
];