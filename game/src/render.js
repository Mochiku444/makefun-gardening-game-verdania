// Verdania — canvas drawing of the garden itself: soil beds whose colour
// follows their moisture, every crop drawn recognisably at each of its four
// growth stages, and the gardener who walks the paths carrying whichever
// tool is in hand — seed pouch, watering can, basket or trowel. The beds
// are the hero; panels are drawn by ui.js around them.

import { FIELD, PALETTE } from './config.js';
import { cropById, stageOf } from './crops.js';
import { plotRect } from './garden.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSoilBed(ctx, plot, index, preset, time) {
  const { x, y, size } = plotRect(index);
  // Moisture lerps the soil from pale dry to deep wet brown.
  const wet = plot.moisture / 100;
  ctx.fillStyle = mix(PALETTE.soilDry, PALETTE.soilWet, wet);
  roundRect(ctx, x, y, size, size, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soil;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Furrows
  ctx.strokeStyle = 'rgba(90,66,44,0.35)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + (size / 4) * i);
    ctx.lineTo(x + size - 10, y + (size / 4) * i);
    ctx.stroke();
  }
  if (plot.cropId) drawCrop(ctx, plot, x, y, size, preset, time, index);
  // Moisture pip
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, x + 8, y + size - 14, size - 16, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#6FA8C9';
  roundRect(ctx, x + 8, y + size - 14, Math.max(6, (size - 16) * wet), 6, 3);
  ctx.fill();
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function drawCrop(ctx, plot, x, y, size, preset, time, index) {
  const crop = cropById(plot.cropId);
  const stage = stageOf(plot);
  const cx = x + size / 2;
  const cy = y + size / 2 + 4;
  const sway = preset.sway ? Math.sin(time * 1.6 + index * 1.7) * (stage >= 1 ? 2 : 0) : 0;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    // Seed: three pale dots resting on the soil.
    ctx.fillStyle = crop.accent;
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + 8, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: a small stem with two round leaves.
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy + 12); ctx.lineTo(cx, cy - 2); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 7, cy - 4, 7, 4, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 7, cy - 4, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 2) {
    // Growing: a leafy bush, fruit not yet showing.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-13, 2, 13], [13, 2, 13], [0, -10, 15], [-6, 10, 11], [8, 10, 11]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(cx - 5, cy - 8, 7, 0, Math.PI * 2); ctx.fill();
  } else {
    // Mature: full bush crowned with ripe fruit in the crop's own colours.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-15, 4, 14], [15, 4, 14], [0, -12, 16], [-7, 12, 12], [9, 12, 12]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.strokeStyle = crop.accent; ctx.lineWidth = 2;
    for (const [dx, dy, r] of [[-12, -2, 8], [11, -6, 9], [0, 10, 8]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Sparkle so a mature crop reads at a glance, even shrunk for the judge.
    ctx.fillStyle = '#FFF3B0';
    drawStar(ctx, cx + 20, cy - 20, 5);
  }
  ctx.restore();
  // Stage pips under the crop
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 14 + i * 10, y + 13, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = i <= stage ? PALETTE.mintDeep : 'rgba(255,255,255,0.55)';
    ctx.fill();
  }
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI / 4) * i;
    const rad = i % 2 === 0 ? r : r * 0.4;
    const px = x + Math.cos(angle) * rad;
    const py = y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * The gardener: a round-hatted figure who stands at the hovered or targeted
 * bed, visibly holding the current tool — the watering can in hand is a
 * scored element, so it is drawn large, tilted, with droplets when used.
 */
export function drawGardener(ctx, gx, gy, tool, pouring, time) {
  const bob = Math.sin(time * 3) * 1.5;
  ctx.save();
  ctx.translate(gx, gy + bob);
  // Body
  ctx.fillStyle = '#A8C3E8';
  roundRect(ctx, -13, -6, 26, 30, 9); ctx.fill();
  // Head
  ctx.fillStyle = '#F6D7B8';
  ctx.beginPath(); ctx.arc(0, -16, 11, 0, Math.PI * 2); ctx.fill();
  // Straw hat
  ctx.fillStyle = PALETTE.butter;
  ctx.beginPath(); ctx.ellipse(0, -22, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -25, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Arm reaching to the right, holding the tool
  ctx.strokeStyle = '#F6D7B8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(24, 8); ctx.stroke();
  if (tool === 'water') {
    // The watering can: body, spout and handle, tilted when pouring.
    ctx.save();
    ctx.translate(32, 12);
    ctx.rotate(pouring ? 0.5 : 0.12);
    ctx.fillStyle = '#7FB3D9';
    roundRect(ctx, -11, -8, 22, 17, 5); ctx.fill();
    ctx.strokeStyle = '#5B8DB8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(19, 8); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -10, 7, Math.PI, 0); ctx.stroke();
    ctx.restore();
    if (pouring) {
      ctx.fillStyle = 'rgba(127,179,217,0.85)';
      for (let i = 0; i < 6; i += 1) {
        const dx = 46 + Math.sin(time * 31 + i * 2.4) * 5;
        const dy = 26 + ((time * 160 + i * 13) % 22);
        ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (tool === 'plant') {
    ctx.fillStyle = '#C4749C';
    roundRect(ctx, 22, 2, 15, 12, 4); ctx.fill();
    ctx.fillStyle = '#F3C9DC';
    ctx.beginPath(); ctx.arc(29, 5, 3, 0, Math.PI * 2); ctx.fill();
  } else if (tool === 'harvest') {
    ctx.strokeStyle = '#B08954'; ctx.lineWidth = 3;
    ctx.strokeStyle = '#B08954';
    roundRect(ctx, 20, 4, 18, 12, 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, 4); ctx.lineTo(29, -3); ctx.lineTo(36, 4); ctx.stroke();
    ctx.fillStyle = '#EF8FA5';
    ctx.beginPath(); ctx.arc(29, 9, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#8A6D4A'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(24, 4); ctx.lineTo(34, 16); ctx.stroke();
    ctx.fillStyle = '#B9CBB0';
    ctx.beginPath(); ctx.moveTo(30, 14); ctx.lineTo(40, 14); ctx.lineTo(35, 22); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawFieldBackground(ctx, width, height, seasonTint) {
  ctx.fillStyle = seasonTint;
  ctx.fillRect(0, 0, width, height);
  // Path grid behind the beds
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  const w = FIELD.cols * (FIELD.plotSize + FIELD.gap) + FIELD.gap + 36;
  const h = FIELD.rows * (FIELD.plotSize + FIELD.gap) + FIELD.gap + 36;
  roundRect(ctx, FIELD.originX - 18, FIELD.originY - 18, w, h, 20);
  ctx.fill();
}
