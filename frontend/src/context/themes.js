export const THEMES = {
  'arcade-rhythm': {
    id: 'arcade-rhythm',
    className: 'theme-arcade',
    label: 'Arcade Rhythm',
    description: 'osu! pink neon on pitch-dark arcade panels',
  },
  'aesthetic-studio': {
    id: 'aesthetic-studio',
    className: 'theme-studio',
    label: 'Aesthetic Studio',
    description: 'Warm studio workspace with soft neutral accents',
  },
};

export const THEME_IDS = Object.keys(THEMES);

export const THEME_CLASS_NAMES = THEME_IDS.map((id) => THEMES[id].className);

export const DEFAULT_THEME = 'arcade-rhythm';
