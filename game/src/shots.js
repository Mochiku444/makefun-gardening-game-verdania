// Verdania — the staged scenes behind ?shot=cover|season|harvest. Each one
// builds a real garden through the game's own rules (plant, water, sleep),
// so the screenshots are honest renders of play: beds at several growth
// stages side by side, the watering can in the gardener's hand, a stocked
// seed shop and harvest basket, and the season calendar on screen.

import { advanceDay, buySeed, newGarden, useTool } from './garden.js';

function plantAndGrow(garden, plan) {
  // plan: [{index, crop, sleeps}] — crops are planted in waves, longest-
  // growing first, and the whole garden sleeps between waves, re-watering
  // every planted bed each morning. A crop with sleeps: 2 is planted two
  // nights before the scene, so the beds honestly show different stages.
  const nights = Math.max(...plan.map((p) => p.sleeps), 0);
  const plantOne = (item) => {
    garden.selectedCrop = item.crop;
    if (garden.seeds[item.crop] <= 0) buySeed(garden, item.crop);
    garden.tool = 'plant';
    useTool(garden, item.index);
    garden.tool = 'water';
    useTool(garden, item.index);
  };
  for (let remaining = nights; remaining >= 0; remaining -= 1) {
    for (const item of plan) if (item.sleeps === remaining) plantOne(item);
    if (remaining === 0) break;
    for (const item of plan) {
      if (garden.plots[item.index].cropId) { garden.tool = 'water'; useTool(garden, item.index); }
    }
    advanceDay(garden);
  }
}

export function stageShot(name) {
  const garden = newGarden();
  garden.coins = 86;
  garden.level = 3;
  garden.xp = 18;
  if (name === 'season') {
    // Late summer: a garden mid-stride, calendar about to turn to autumn.
    garden.day = 13;
    garden.weather = 'clear';
    plantAndGrow(garden, [
      { index: 0, crop: 'tomato', sleeps: 4 },
      { index: 1, crop: 'melon', sleeps: 3 },
      { index: 2, crop: 'carrot', sleeps: 3 },
      { index: 3, crop: 'turnip', sleeps: 2 },
      { index: 7, crop: 'tomato', sleeps: 2 },
      { index: 8, crop: 'carrot', sleeps: 1 },
      { index: 13, crop: 'melon', sleeps: 1 },
      { index: 14, crop: 'turnip', sleeps: 0 },
    ]);
    garden.day = 13;
    garden.weather = 'clear';
    garden.tool = 'harvest';
    garden.message = 'The Blush Tomatoes are ripe — harvest before autumn turns.';
    garden.stats.harvested = 6;
    garden.harvest.carrot = 2;
    return { garden, focus: 0 };
  }
  if (name === 'harvest') {
    // Spring again, second year: basket filling, goals nearly done.
    garden.day = 30;
    garden.weather = 'rain';
    garden.level = 4;
    plantAndGrow(garden, [
      { index: 4, crop: 'frostberry', sleeps: 0 },
      { index: 5, crop: 'pumpkin', sleeps: 6 },
      { index: 6, crop: 'melon', sleeps: 5 },
      { index: 10, crop: 'tomato', sleeps: 4 },
      { index: 11, crop: 'carrot', sleeps: 3 },
      { index: 16, crop: 'turnip', sleeps: 2 },
      { index: 17, crop: 'carrot', sleeps: 1 },
      { index: 22, crop: 'turnip', sleeps: 0 },
    ]);
    garden.day = 30;
    garden.weather = 'rain';
    for (const plot of garden.plots) if (plot.cropId) plot.moisture = 100;
    garden.harvest.tomato = 3;
    garden.harvest.melon = 1;
    garden.harvest.pumpkin = 2;
    garden.stats.harvested = 14;
    garden.stats.earned = 210;
    garden.goalsDone = ['first-harvest', 'harvest-10'];
    garden.tool = 'harvest';
    garden.message = 'Rain today — every bed watered for free. Harvest the ripe ones!';
    return { garden, focus: 5 };
  }
  // cover (default): a bright spring morning, every stage on show, and the
  // watering can in hand over a thirsty sprout.
  plantAndGrow(garden, [
    { index: 0, crop: 'carrot', sleeps: 3 },
    { index: 1, crop: 'turnip', sleeps: 2 },
    { index: 2, crop: 'tomato', sleeps: 2 },
    { index: 6, crop: 'carrot', sleeps: 2 },
    { index: 7, crop: 'turnip', sleeps: 1 },
    { index: 8, crop: 'tomato', sleeps: 1 },
    { index: 12, crop: 'carrot', sleeps: 1 },
    { index: 13, crop: 'turnip', sleeps: 0 },
    { index: 18, crop: 'carrot', sleeps: 0 },
  ]);
  garden.day = 4;
  garden.weather = 'clear';
  garden.tool = 'water';
  garden.message = 'Spring, day 4 — water the young sprouts, then sleep to grow them.';
  return { garden, focus: 7 };
}
