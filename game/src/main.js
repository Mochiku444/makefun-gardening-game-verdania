// Verdania — the game loop and screen flow: lobby (with the Settings that
// live there and nowhere else), how-to, and the garden itself. The loop runs
// on requestAnimationFrame with a clamped delta, particles are pooled, and
// resizing never resets a run in progress.

import { GRAPHICS_PRESETS, PALETTE, SETTINGS_KEY, VIEW } from './config.js';
import { GardenAudio } from './audio.js';
import { Input, hitTest } from './input.js';
import {
  advanceDay, buySeed, clearSave, loadGarden, newGarden, plotAt, plotRect,
  saveGarden, sellAllHarvest, sellHarvest, useTool,
} from './garden.js';
import { CROPS } from './crops.js';
import { drawFieldBackground, drawGardener, drawSoilBed } from './render.js';
import { seasonOf } from './seasons.js';
import { stageShot } from './shots.js';
import {
  drawCalendar, drawGoals, drawHowTo, drawInventory, drawLobby, drawMessage,
  drawSeedShop, drawToolBar, drawTopBar,
} from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const settings = loadSettings();
const audio = new GardenAudio();
audio.muted = settings.muted;
audio.musicOn = settings.music;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const state = {
  screen: shotName ? 'game' : 'lobby',
  garden: null,
  hasSave: !!loadGarden(),
  settings,
  audio,
  focus: 7, // keyboard-focused plot index
  hover: -1,
  time: 0,
  pourUntil: 0,
  particles: [],
  hits: [],
};

if (shotName) {
  const staged = stageShot(shotName);
  state.garden = staged.garden;
  state.focus = staged.focus;
  state.garden.muted = audio.muted;
} else {
  state.garden = newGarden();
  state.garden.muted = audio.muted;
}

const input = new Input(canvas, VIEW.width, VIEW.height);
applyPreset();

function loadSettings() {
  const base = { gfx: defaultGfx(), muted: false, music: true };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch { /* fall through */ }
  return base;
}

function defaultGfx() {
  return window.innerWidth <= 760 ? 'medium' : 'high';
}

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}

function applyPreset() {
  const preset = GRAPHICS_PRESETS[settings.gfx] || GRAPHICS_PRESETS.high;
  const ratio = Math.min(window.devicePixelRatio || 1, preset.pixelRatio);
  canvas.width = Math.round(VIEW.width * ratio);
  canvas.height = Math.round(VIEW.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

window.addEventListener('resize', applyPreset);
window.addEventListener('orientationchange', applyPreset);

// ---- particles (pooled, capped by the graphics preset) ----
function spawnParticles(x, y, color, count) {
  const preset = GRAPHICS_PRESETS[settings.gfx] || GRAPHICS_PRESETS.high;
  const n = Math.round(count * preset.particles);
  for (let i = 0; i < n; i += 1) {
    if (state.particles.length > 220) state.particles.shift();
    state.particles.push({
      x, y, vx: (Math.sin(i * 2.7) * 40) + (i % 5 - 2) * 14,
      vy: -50 - (i % 4) * 22, life: 0.7, color, r: 2.5 + (i % 3),
    });
  }
}

function stepParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) { state.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 130 * dt;
  }
}

function drawParticles() {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- actions ----
function doSleep() {
  advanceDay(state.garden);
  audio.play('sleep');
  saveGarden(state.garden);
}

function handleButton(id) {
  const garden = state.garden;
  audio.ensure();
  if (state.screen === 'lobby') {
    if (id === 'start') {
      state.garden = loadGarden() || newGarden();
      state.garden.muted = audio.muted;
      state.screen = 'game';
      if (settings.music && !audio.muted) audio.startMusic();
      audio.play('click');
    } else if (id === 'newgame') {
      clearSave();
      state.garden = newGarden();
      state.garden.muted = audio.muted;
      state.hasSave = false;
      state.screen = 'game';
      audio.play('click');
    } else if (id === 'howto') { state.screen = 'howto'; audio.play('click'); }
    else if (id.startsWith('gfx:')) { settings.gfx = id.slice(4); saveSettings(); applyPreset(); audio.play('click'); }
    else if (id === 'musictoggle') {
      settings.music = !settings.music; audio.musicOn = settings.music;
      if (!settings.music) audio.stopMusic(); else if (!audio.muted) audio.startMusic();
      saveSettings();
    } else if (id === 'soundtoggle') {
      settings.muted = !settings.muted; audio.setMuted(settings.muted); garden.muted = audio.muted; saveSettings();
    }
    return;
  }
  if (state.screen === 'howto') {
    if (id === 'back') state.screen = 'lobby';
    return;
  }
  // game screen
  if (id === 'sleep') doSleep();
  else if (id === 'lobby') { saveGarden(garden); state.screen = 'lobby'; state.hasSave = true; }
  else if (id === 'mute') { settings.muted = !settings.muted; audio.setMuted(settings.muted); garden.muted = audio.muted; saveSettings(); }
  else if (id === 'save') { saveGarden(garden); garden.message = 'Garden saved.'; audio.play('click'); }
  else if (id === 'sellall') { if (sellAllHarvest(garden)) audio.play('coin'); else audio.play('bump'); }
  else if (id.startsWith('tool:')) { garden.tool = id.slice(5); audio.play('click'); }
  else if (id.startsWith('seed:')) {
    const cropId = id.slice(5);
    garden.selectedCrop = cropId;
    if (buySeed(garden, cropId)) audio.play('coin'); else audio.play('bump');
  } else if (id.startsWith('sell:')) {
    if (sellHarvest(garden, id.slice(5))) audio.play('coin'); else audio.play('bump');
  }
}

function handlePlotClick(index) {
  const garden = state.garden;
  state.focus = index;
  const before = garden.goalsDone.length;
  const event = useTool(garden, index);
  const rect = plotRect(index);
  const pan = (rect.x + rect.size / 2 - VIEW.width / 2) / (VIEW.width / 2);
  audio.play(event, pan);
  if (event === 'water') { state.pourUntil = state.time + 0.45; spawnParticles(rect.x + rect.size / 2, rect.y + 20, '#7FB3D9', 10); }
  if (event === 'plant') spawnParticles(rect.x + rect.size / 2, rect.y + rect.size / 2, '#C4749C', 8);
  if (event === 'harvest') spawnParticles(rect.x + rect.size / 2, rect.y + rect.size / 2, '#F5E8AE', 14);
  if (garden.goalsDone.length > before) audio.play('goal');
  saveGarden(garden);
}

function handleKeys() {
  const garden = state.garden;
  if (state.screen !== 'game') {
    if (input.pressed.has('Enter') && state.screen === 'lobby') handleButton('start');
    return;
  }
  const cols = 6;
  if (input.pressed.has('ArrowLeft') || input.pressed.has('KeyA')) state.focus = Math.max(0, state.focus - 1);
  if (input.pressed.has('ArrowRight') || input.pressed.has('KeyD')) state.focus = Math.min(23, state.focus + 1);
  if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) state.focus = Math.max(0, state.focus - cols);
  if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) state.focus = Math.min(23, state.focus + cols);
  if (input.pressed.has('Enter') || input.pressed.has('Space')) handlePlotClick(state.focus);
  if (input.pressed.has('Digit1')) garden.tool = 'plant';
  if (input.pressed.has('Digit2')) garden.tool = 'water';
  if (input.pressed.has('Digit3')) garden.tool = 'harvest';
  if (input.pressed.has('Digit4')) garden.tool = 'clear';
  if (input.pressed.has('KeyN')) doSleep();
  if (input.pressed.has('KeyM')) handleButton('mute');
  if (input.pressed.has('KeyQ') || input.pressed.has('KeyE')) {
    const dir = input.pressed.has('KeyQ') ? -1 : 1;
    const ids = CROPS.map((c) => c.id);
    let i = ids.indexOf(garden.selectedCrop);
    i = (i + dir + ids.length) % ids.length;
    garden.selectedCrop = ids[i];
  }
}

// ---- drawing ----
function drawGame() {
  const garden = state.garden;
  const hits = state.hits;
  hits.length = 0;
  drawFieldBackground(ctx, VIEW.width, VIEW.height, seasonOf(garden.day).tint);
  for (let i = 0; i < garden.plots.length; i += 1) {
    drawSoilBed(ctx, garden.plots[i], i, GRAPHICS_PRESETS[settings.gfx], state.time);
  }
  // Hover / focus ring
  const ringIndex = state.hover >= 0 ? state.hover : state.focus;
  if (ringIndex >= 0) {
    const rect = plotRect(ringIndex);
    ctx.strokeStyle = PALETTE.blushDeep;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(rect.x - 4, rect.y - 4, rect.size + 8, rect.size + 8, 14); ctx.stroke();
  }
  // Gardener stands below the focused bed, tool in hand.
  const focusRect = plotRect(state.focus);
  const pouring = state.time < state.pourUntil;
  drawGardener(ctx, focusRect.x + focusRect.size + 26, focusRect.y + focusRect.size - 6, garden.tool, pouring, state.time);
  drawParticles();
  drawTopBar(ctx, garden, hits);
  drawSeedShop(ctx, garden, hits);
  drawInventory(ctx, garden, hits);
  drawCalendar(ctx, garden);
  drawGoals(ctx, garden);
  drawMessage(ctx, garden);
  drawToolBar(ctx, garden, hits);
  // Weather dressing
  if (garden.weather === 'rain') drawRain();
  if (garden.weather === 'snow') drawSnow();
}

function drawRain() {
  ctx.strokeStyle = 'rgba(110,160,200,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173 + state.time * 420) % 1300) - 10;
    const y = ((i * 97 + state.time * 640) % 820) - 10;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
  }
  ctx.stroke();
}

function drawSnow() {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 34; i += 1) {
    const x = ((i * 211 + Math.sin(state.time + i) * 18) % 1280);
    const y = ((i * 89 + state.time * 46) % 800);
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function draw() {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === 'lobby') { state.hits.length = 0; drawLobby(ctx, state, state.hits); }
  else if (state.screen === 'howto') { state.hits.length = 0; drawHowTo(ctx, state.hits); }
  else drawGame();
}

// ---- frame ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  stepParticles(dt);
  // Hover plot from the mouse
  if (state.screen === 'game') {
    const idx = plotAt(state.garden, input.mouse.x, input.mouse.y);
    state.hover = idx === null ? -1 : idx;
  }
  if (input.clicked) {
    audio.ensure();
    const id = hitTest(state.hits, input.clicked.x, input.clicked.y);
    if (id) handleButton(id);
    else if (state.screen === 'game') {
      const idx = plotAt(state.garden, input.clicked.x, input.clicked.y);
      if (idx !== null) handlePlotClick(idx);
    }
  }
  handleKeys();
  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
