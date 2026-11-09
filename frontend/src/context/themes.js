export const THEMES = {
  coffeehouse: {
    id: 'coffeehouse',
    className: 'theme-coffeehouse',
    label: 'Coffeehouse',
    description: 'Cream and espresso',
  },
  'aesthetic-studio': {
    id: 'aesthetic-studio',
    className: 'theme-studio',
    label: 'Aesthetic Studio',
    description: 'Warm lamplit dark mode',
  },
  'arcade-rhythm': {
    id: 'arcade-rhythm',
    className: 'theme-arcade',
    label: 'Arcade Rhythm',
    description: 'Plum and soft rose',
  },
};

export const THEME_IDS = Object.keys(THEMES);
export const THEME_CLASS_NAMES = THEME_IDS.map((id) => THEMES[id].className);
export const DEFAULT_THEME = 'coffeehouse';
