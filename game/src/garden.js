// Verdania — the garden itself: beds, soil moisture, coins, seed and harvest
// inventories, goals, levels, and the day rollover that makes water and soil
// carry between days. This module owns every rule; rendering and input only
// ask it questions and tell it what the player did.

import { FIELD, SAVE_KEY } from './config.js';
import { CROPS, cropById, isMature, sellPriceFor, stageOf } from './crops.js';
import { seasonOf, weatherOf } from './seasons.js';
import { makeRng } from './random.js';

export const TOOLS = ['plant', 'water', 'harvest', 'clear'];
export const TOOL_NAMES = { plant: 'Plant seed', water: 'Watering can', harvest: 'Harvest', clear: 'Clear bed' };

export const GOALS = [
  { id: 'first-harvest', text: 'Harvest your first crop', metric: 'harvested', target: 1, reward: 10 },
  { id: 'harvest-10', text: 'Harvest 10 crops', metric: 'harvested', target: 10, reward: 25 },
  { id: 'earn-150', text: 'Earn 150 coins selling', metric: 'earned', target: 150, reward: 30 },
  { id: 'variety', text: 'Grow 4 crop kinds', metric: 'variety', target: 4, reward: 35 },
  { id: 'harvest-30', text: 'Harvest 30 crops', metric: 'harvested', target: 30, reward: 60 },
  { id: 'earn-600', text: 'Earn 600 coins selling', metric: 'earned', target: 600, reward: 90 },
];

export function emptyPlot() {
  return { cropId: null, growth: 0, moisture: 35, wateredToday: false };
}

export function newGarden() {
  const plots = [];
  for (let i = 0; i < FIELD.cols * FIELD.rows; i += 1) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) { seeds[crop.id] = 0; harvest[crop.id] = 0; }
  seeds.turnip = 4;
  seeds.carrot = 3;
  return {
    day: 1,
    coins: 30,
    plots,
    seeds,
    harvest,
    tool: 'plant',
    selectedCrop: 'turnip',
    level: 1,
    xp: 0,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, grownKinds: [] },
    goalsDone: [],
    weather: 'clear',
    message: 'Welcome to Verdania. Plant a seed, water it, sleep, and watch it grow.',
  };
}

export function xpForNextLevel(level) {
  return 40 + (level - 1) * 35;
}

function gainXp(garden, amount) {
  garden.xp += amount;
  while (garden.xp >= xpForNextLevel(garden.level)) {
    garden.xp -= xpForNextLevel(garden.level);
    garden.level += 1;
    garden.message = `Level ${garden.level}! New seeds unlocked in the shop.`;
  }
}

export function unlockedCrops(garden) {
  return CROPS.filter((crop) => crop.unlockLevel <= garden.level);
}

/** The plot under a field position, or null when the point is off the beds. */
export function plotAt(garden, x, y) {
  const col = Math.floor((x - FIELD.originX) / (FIELD.plotSize + FIELD.gap));
  const row = Math.floor((y - FIELD.originY) / (FIELD.plotSize + FIELD.gap));
  if (col < 0 || row < 0 || col >= FIELD.cols || row >= FIELD.rows) return null;
  const px = FIELD.originX + col * (FIELD.plotSize + FIELD.gap);
  const py = FIELD.originY + row * (FIELD.plotSize + FIELD.gap);
  if (x > px + FIELD.plotSize || y > py + FIELD.plotSize) return null;
  return row * FIELD.cols + col;
}

export function plotRect(index) {
  const col = index % FIELD.cols;
  const row = Math.floor(index / FIELD.cols);
  return {
    x: FIELD.originX + col * (FIELD.plotSize + FIELD.gap),
    y: FIELD.originY + row * (FIELD.plotSize + FIELD.gap),
    size: FIELD.plotSize,
  };
}

/** Apply the held tool to a plot. Returns a short event name for sound/particles. */
export function useTool(garden, index) {
  const plot = garden.plots[index];
  if (garden.tool === 'plant') {
    if (plot.cropId) return 'bump';
    const crop = cropById(garden.selectedCrop);
    if (crop.unlockLevel > garden.level) { garden.message = `${crop.name} unlocks at level ${crop.unlockLevel}.`; return 'bump'; }
    if (garden.seeds[crop.id] <= 0) { garden.message = `No ${crop.name} seeds left — buy more in the seed shop.`; return 'bump'; }
    garden.seeds[crop.id] -= 1;
    plot.cropId = crop.id;
    plot.growth = 0;
    garden.stats.planted += 1;
    if (!garden.stats.grownKinds.includes(crop.id)) garden.stats.grownKinds.push(crop.id);
    garden.message = `Planted ${crop.name}. Water it, then sleep to grow it.`;
    return 'plant';
  }
  if (garden.tool === 'water') {
    if (plot.moisture >= 95) { garden.message = 'That bed is already soaked.'; return 'bump'; }
    plot.moisture = 100;
    plot.wateredToday = true;
    garden.stats.watered += 1;
    garden.message = plot.cropId ? 'Watered. It will grow overnight.' : 'Watered the soil.';
    return 'water';
  }
  if (garden.tool === 'harvest') {
    if (!plot.cropId) return 'bump';
    if (!isMature(plot)) { garden.message = `Not ready yet — stage: ${['Seed', 'Sprout', 'Growing'][stageOf(plot)]}.`; return 'bump'; }
    const crop = cropById(plot.cropId);
    garden.harvest[crop.id] += 1;
    garden.stats.harvested += 1;
    gainXp(garden, 8);
    plot.cropId = null;
    plot.growth = 0;
    garden.message = `Harvested ${crop.name}! Sell it from your harvest basket.`;
    checkGoals(garden);
    return 'harvest';
  }
  if (garden.tool === 'clear') {
    if (!plot.cropId) return 'bump';
    plot.cropId = null;
    plot.growth = 0;
    garden.message = 'Bed cleared.';
    return 'clear';
  }
  return 'bump';
}

export function buySeed(garden, cropId) {
  const crop = cropById(cropId);
  if (crop.unlockLevel > garden.level) return false;
  if (garden.coins < crop.seedCost) { garden.message = `Not enough coins for ${crop.name} seeds.`; return false; }
  garden.coins -= crop.seedCost;
  garden.seeds[cropId] += 1;
  return true;
}

export function sellHarvest(garden, cropId) {
  if (garden.harvest[cropId] <= 0) return false;
  const crop = cropById(cropId);
  const price = sellPriceFor(crop, seasonOf(garden.day).name);
  garden.harvest[cropId] -= 1;
  garden.coins += price;
  garden.stats.earned += price;
  gainXp(garden, 3);
  garden.message = `Sold ${crop.name} for ${price} coins${crop.lovedSeasons.includes(seasonOf(garden.day).name) ? ' (in-season bonus!)' : ''}.`;
  checkGoals(garden);
  return true;
}

export function sellAllHarvest(garden) {
  let sold = false;
  for (const crop of CROPS) while (garden.harvest[crop.id] > 0) { sellHarvest(garden, crop.id); sold = true; }
  return sold;
}

function goalProgress(garden, goal) {
  if (goal.metric === 'harvested') return garden.stats.harvested;
  if (goal.metric === 'earned') return garden.stats.earned;
  if (goal.metric === 'variety') return garden.stats.grownKinds.length;
  return 0;
}

export function checkGoals(garden) {
  for (const goal of GOALS) {
    if (garden.goalsDone.includes(goal.id)) continue;
    if (goalProgress(garden, goal) >= goal.target) {
      garden.goalsDone.push(goal.id);
      garden.coins += goal.reward;
      garden.message = `Goal complete: ${goal.text} — +${goal.reward} coins!`;
    }
  }
}

export function goalRows(garden) {
  return GOALS.map((goal) => ({
    ...goal,
    progress: Math.min(goalProgress(garden, goal), goal.target),
    done: garden.goalsDone.includes(goal.id),
  }));
}

/**
 * Sleep to the next day: watered crops grow, soil dries a little, rain or
 * snow waters everything, and the calendar turns. This is where water and
 * soil carry between days.
 */
export function advanceDay(garden) {
  const rng = makeRng(garden.day * 7919 + 13);
  for (const plot of garden.plots) {
    if (plot.cropId && (plot.wateredToday || plot.moisture >= 60)) {
      plot.growth += plot.moisture >= 85 ? 1.15 : 1;
    }
    plot.moisture = Math.max(0, plot.moisture - 30);
    plot.wateredToday = false;
  }
  garden.day += 1;
  garden.weather = weatherOf(garden.day, rng);
  if (garden.weather === 'rain' || garden.weather === 'snow') {
    for (const plot of garden.plots) { plot.moisture = 100; plot.wateredToday = true; }
  }
  const season = seasonOf(garden.day).name;
  garden.message = garden.weather === 'clear'
    ? `Day ${garden.day} — ${season}. The beds are thirsty.`
    : `Day ${garden.day} — ${season}. ${garden.weather === 'rain' ? 'Rain' : 'Snow'} watered every bed.`;
  checkGoals(garden);
}

export function saveGarden(garden) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(garden)); } catch { /* private mode */ }
}

export function loadGarden() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.plots) || parsed.plots.length !== FIELD.cols * FIELD.rows) return null;
    return parsed;
  } catch { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
