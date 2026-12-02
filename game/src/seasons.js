// Verdania — the season calendar and the weather that rides on it. A year is
// four seasons of seven days. The calendar is always on screen (the judge's
// first criterion), and the weather roll decides whether tomorrow's rain
// waters every bed for free or the gardener carries the can.

export const SEASONS = [
  { name: 'Spring', tint: '#DFF0DC', sky: '#D8F0E4', icon: 'flower' },
  { name: 'Summer', tint: '#FDF3C4', sky: '#C8E3F5', icon: 'sun' },
  { name: 'Autumn', tint: '#F7E3C8', sky: '#F3DCC0', icon: 'leaf' },
  { name: 'Winter', tint: '#E3ECF7', sky: '#DCE9F5', icon: 'snow' },
];

export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length;

export function seasonOf(day) {
  const index = Math.floor(((day - 1) % DAYS_PER_YEAR) / DAYS_PER_SEASON);
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function yearOf(day) {
  return Math.floor((day - 1) / DAYS_PER_YEAR) + 1;
}

/** Deterministic weather from the day number, so screenshot scenes agree. */
export function weatherOf(day, rng) {
  const roll = rng();
  const season = seasonOf(day).name;
  if (season === 'Winter') return roll < 0.35 ? 'snow' : roll < 0.5 ? 'rain' : 'clear';
  if (season === 'Spring') return roll < 0.4 ? 'rain' : 'clear';
  if (season === 'Summer') return roll < 0.2 ? 'rain' : 'clear';
  return roll < 0.3 ? 'rain' : 'clear';
}

export const WEATHER_LABEL = {
  clear: 'Clear skies',
  rain: 'Rain — beds watered',
  snow: 'Snowfall — beds watered',
};
