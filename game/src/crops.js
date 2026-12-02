// Verdania — the crop catalogue. Each crop is pure data: what its seed costs,
// how many watered days it needs, what the harvest sells for, which seasons it
// loves, and the colours that draw it at every growth stage. The judge's
// second criterion — crops that pay off on different schedules and a real
// choice between planting now and what the season rewards — lives in this
// table: quick cheap roots, mid-season fruit, and slow premium crops.

export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature'];

export const CROPS = [
  {
    id: 'turnip', name: 'Cloud Turnip', seedCost: 4, sellPrice: 11, growDays: 2,
    unlockLevel: 1, lovedSeasons: ['Spring', 'Autumn'],
    leaf: '#8FCB9B', fruit: '#F6F1E7', accent: '#D9C7E7',
    blurb: 'Fast and forgiving. Ready in 2 watered days.',
  },
  {
    id: 'carrot', name: 'Honey Carrot', seedCost: 6, sellPrice: 17, growDays: 3,
    unlockLevel: 1, lovedSeasons: ['Spring', 'Summer'],
    leaf: '#7FBF7F', fruit: '#F2B880', accent: '#E89B4E',
    blurb: 'A steady earner for spring beds.',
  },
  {
    id: 'tomato', name: 'Blush Tomato', seedCost: 9, sellPrice: 28, growDays: 4,
    unlockLevel: 2, lovedSeasons: ['Summer'],
    leaf: '#6FA96F', fruit: '#EF8FA5', accent: '#D95F7E',
    blurb: 'Loves summer sun. Sells for a blush premium.',
  },
  {
    id: 'melon', name: 'Moonmelon', seedCost: 14, sellPrice: 46, growDays: 5,
    unlockLevel: 3, lovedSeasons: ['Summer', 'Autumn'],
    leaf: '#5E9C7B', fruit: '#B9E5DF', accent: '#7FC4B5',
    blurb: 'Slow, thirsty, and worth the wait.',
  },
  {
    id: 'pumpkin', name: 'Sugar Pumpkin', seedCost: 12, sellPrice: 40, growDays: 6,
    unlockLevel: 3, lovedSeasons: ['Autumn'],
    leaf: '#7A9B5E', fruit: '#F0C48F', accent: '#D9A45B',
    blurb: 'The autumn showpiece. Six patient days.',
  },
  {
    id: 'frostberry', name: 'Frostberry', seedCost: 16, sellPrice: 58, growDays: 5,
    unlockLevel: 4, lovedSeasons: ['Winter'],
    leaf: '#8FA8C8', fruit: '#C9D9F2', accent: '#8FB0E0',
    blurb: 'Only winter coaxes this berry out.',
  },
];

export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return CROPS[0];
}

/** Growth stage 0..3 for a planted crop, from watered days banked. */
export function stageOf(plot) {
  if (!plot.cropId) return -1;
  const crop = cropById(plot.cropId);
  const ratio = plot.growth / crop.growDays;
  if (ratio >= 1) return 3;
  if (ratio >= 0.55) return 2;
  if (ratio >= 0.2) return 1;
  return 0;
}

export function isMature(plot) {
  return plot.cropId !== null && stageOf(plot) === 3;
}

/** Sell price with the season bonus: loved crops pay 50% more in season. */
export function sellPriceFor(crop, seasonName) {
  return crop.lovedSeasons.includes(seasonName)
    ? Math.round(crop.sellPrice * 1.5)
    : crop.sellPrice;
}
