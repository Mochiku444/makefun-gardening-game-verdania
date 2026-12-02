// Verdania — shared constants: the field layout, the pastel palette for this
// garden, and the graphics presets. Every other module reads its numbers and
// colours from here so the whole game stays in one visual language.

export const VIEW = { width: 1280, height: 800 };

export const FIELD = {
  cols: 6,
  rows: 4,
  plotSize: 92,
  gap: 14,
  originX: 300,
  originY: 168,
};

export const DAY_SECONDS = 150; // one in-game day of real time before dusk

// Pastel identity for Verdania: sage, mint, butter and blush over cream,
// with a deep moss green for emphasis text. No orange anywhere.
export const PALETTE = {
  cream: '#FFF6E3',
  paper: '#FFFBF0',
  sage: '#B9CBB0',
  sageDeep: '#7D9B76',
  mint: '#C8E6D5',
  mintDeep: '#5E9C7B',
  butter: '#F5E8AE',
  butterDeep: '#C9A93C',
  blush: '#F3C9DC',
  blushDeep: '#C4749C',
  sky: '#C8E3F5',
  soil: '#A98A68',
  soilWet: '#7A5F45',
  soilDry: '#C4A87F',
  moss: '#3E5C3A',
  ink: '#44503C',
  white: '#FFFFFF',
};

export const GRAPHICS_PRESETS = {
  low: { label: 'Low', pixelRatio: 1, particles: 0.3, shadows: false, sway: false },
  medium: { label: 'Medium', pixelRatio: 1.5, particles: 0.6, shadows: true, sway: true },
  high: { label: 'High', pixelRatio: 2, particles: 1, shadows: true, sway: true },
};

export const SAVE_KEY = 'verdania-save-v1';
export const SETTINGS_KEY = 'verdania-settings-v1';
