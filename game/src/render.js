// render.js — draws the whole game as large, high-contrast ASCII on
// canvas: title bar, region grid with intent tags over foes, an
// always-visible panel (seed, region x/9, quest, true clue, gear,
// HP/stamina, turn), the 3x3 pass map, and the run's outcome.
// Sized so every label still reads when a screenshot is shrunk.

import { W, H, TILE, REGION_POS, REGION_DANGER, currentRegion, tileAt } from './world.js';
import { GEAR } from './quests.js';
import { INTENTS } from './combat.js';

const CW = 27, CH = 32;          // tile cell size in px
const MAP_X = 14, MAP_Y = 64;    // map origin
const PANEL_X = 842;
const INK = '#e8f1ff', DIM = '#9db8d9', GOLD = '#ffd166';
const FONT = 'ui-monospace, Menlo, Consolas, monospace';

const TILE_STYLE = {
  '#': ['#6f93bd', '#16263f'], '.': ['#cfe4ff', '#0d1830'],
  ',': ['#b8a888', '#141c2e'], '~': ['#67e8f9', '#0b2b3a'],
  '^': ['#a3e635', '#16260f'], ':': ['#c792ff', '#221238'],
  'X': ['#ff7b72', '#2b0f14'], 'A': ['#fb923c', '#2b1a0b'],
  '+': ['#ffd166', '#2b2108'], '<': ['#7ee787', '#0d2818'],
};
export const TILE_LEGEND =
  '# cliff  . snow  , scree  ~ ice  ^ high ground(+1 dmg)  : choke(-1 taken)  X chasm  A avalanche  + pass exit';

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, size, maxWidth, color, lineH = size + 5) {
  ctx.font = `bold ${size}px ${FONT}`;
  const words = str.split(' ');
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      text(ctx, line.trim(), x, y, size, color);
      y += lineH; line = '';
    }
    line += word + ' ';
  }
  if (line.trim()) { text(ctx, line.trim(), x, y, size, color); y += lineH; }
  return y;
}

function box(ctx, x, y, w, h, fill = '#101c33', stroke = '#33517d') {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = '#1b2a47'; ctx.fillRect(x, y - 9, w, 18);
  ctx.fillStyle = color; ctx.fillRect(x, y - 9, Math.max(0, w * frac), 18);
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#0a0f1c'; ctx.lineWidth = 3;
  ctx.strokeText(label, x + w / 2, y + 1);
  text(ctx, label, x + w / 2, y + 1, 15, '#ffffff', 'center');
}

function drawGrid(ctx, state) {
  const region = currentRegion(state);
  const p = state.player;
  const sight = region.dark ? (p.gear.includes('lantern') ? 9 : 2) : 99;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = MAP_X + x * CW, py = MAP_Y + y * CH;
      const dist = Math.max(Math.abs(x - p.x), Math.abs(y - p.y));
      if (dist > sight) {
        ctx.fillStyle = '#05080f'; ctx.fillRect(px, py, CW, CH);
        continue;
      }
      const tile = tileAt(region, x, y);
      const [fg, bg] = TILE_STYLE[tile] || TILE_STYLE['.'];
      ctx.fillStyle = bg; ctx.fillRect(px, py, CW, CH);
      text(ctx, tile, px + CW / 2, py + CH / 2 + 1, 24, fg, 'center');
    }
  }
  const glyph = (ch, x, y, color, size = 27) => {
    const px = MAP_X + x * CW, py = MAP_Y + y * CH;
    ctx.fillStyle = '#0a0f1c'; ctx.fillRect(px + 1, py + 1, CW - 2, CH - 2);
    text(ctx, ch, px + CW / 2, py + CH / 2 + 1, size, color, 'center');
  };
  if (region.shrine) glyph('!', region.shrine.x, region.shrine.y, GOLD);
  for (const item of region.pickups)
    if (!item.taken) glyph(item.glyph, item.x, item.y, '#7ee787');
  if (region.objective && !state.quest.complete)
    glyph(region.objective.glyph, region.objective.x, region.objective.y, '#ff7b72', 29);
  for (const foe of region.foes) {
    if (foe.hp <= 0) continue;
    if (Math.max(Math.abs(foe.x - p.x), Math.abs(foe.y - p.y)) > sight) continue;
    glyph(foe.glyph, foe.x, foe.y, foe.color, 28);
    // Intent tag: the tactical choice, readable at a glance.
    const tag = `${foe.glyph} ${foe.intent}${foe.intent === 'CHARGE' ? '>' + (foe.dmg + 1) : ''} HP${foe.hp}`;
    ctx.font = `bold 14px ${FONT}`;
    const tw = ctx.measureText(tag).width + 10;
    const tx = Math.min(MAP_X + W * CW - tw, Math.max(MAP_X, MAP_X + foe.x * CW + CW / 2 - tw / 2));
    const ty = MAP_Y + foe.y * CH - 12;
    ctx.fillStyle = foe.intent === 'CHARGE' ? '#5c1414' : '#101c33';
    ctx.fillRect(tx, ty - 10, tw, 20);
    ctx.strokeStyle = foe.color; ctx.lineWidth = 1; ctx.strokeRect(tx, ty - 10, tw, 20);
    text(ctx, tag, tx + tw / 2, ty + 1, 14, foe.intent === 'CHARGE' ? '#ffb4ab' : INK, 'center');
  }
  // The one adventurer.
  const px = MAP_X + p.x * CW, py = MAP_Y + p.y * CH;
  ctx.fillStyle = GOLD; ctx.fillRect(px, py, CW, CH);
  text(ctx, '@', px + CW / 2, py + CH / 2 + 1, 29, '#0a0f1c', 'center');
  const banner = (str, color) => {
    ctx.font = `bold 17px ${FONT}`;
    const w = ctx.measureText(str).width + 20;
    ctx.fillStyle = '#0a0f1c'; ctx.fillRect(MAP_X + 4, MAP_Y + 4, w, 26);
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(MAP_X + 4, MAP_Y + 4, w, 26);
    text(ctx, str, MAP_X + 14, MAP_Y + 18, 17, color);
  };
  if (region.dark)
    banner(p.gear.includes('lantern') ? 'LANTERN LIT — the hollow opens' : 'DARK! No lantern: you see 2 tiles', GOLD);
  if (region.changed)
    banner('PASS CHANGED: avalanche rubble (A) seals the old trail!', '#fb923c');
}

function drawPanel(ctx, state) {
  const p = state.player;
  const region = currentRegion(state);
  box(ctx, PANEL_X, MAP_Y, 424, H * CH);
  const x = PANEL_X + 16;
  let y = MAP_Y + 22;
  text(ctx, `SEED ${state.seed}   TURN ${state.turn}`, x, y, 18, GOLD);
  text(ctx, state.phase === 'RETURN' ? 'RETURN!' : 'CLIMB', PANEL_X + 408, y, 18,
    state.phase === 'RETURN' ? '#fb923c' : DIM, 'right');
  y += 28;
  text(ctx, `REGION ${state.region}/9  ${region.name}`, x, y, 22, INK); y += 30;
  text(ctx, 'QUEST', x, y, 15, GOLD); y += 20;
  y = wrap(ctx, `${state.quest.title}: ${state.quest.goal}`, x, y, 16, 392, INK, 20); y += 4;
  text(ctx, 'TRUE CLUE (never lies)', x, y, 15, GOLD); y += 20;
  y = wrap(ctx, state.clue, x, y, 16, 392, '#a5d6ff', 20); y += 6;
  text(ctx, 'GEAR — found in the pass, gates danger', x, y, 15, GOLD); y += 22;
  for (const gear of GEAR) {
    const has = p.gear.includes(gear.id);
    text(ctx, `${has ? '[x]' : '[ ]'} ${gear.glyph} ${gear.name}`, x, y, 16, has ? '#7ee787' : DIM);
    text(ctx, gear.opens, PANEL_X + 408, y, 14, DIM, 'right', 'normal');
    y += 21;
  }
  y += 6;
  bar(ctx, x, y, 392, p.hp / p.maxHp, '#ff7b72', `HP ${p.hp}/${p.maxHp}`); y += 27;
  bar(ctx, x, y, 392, p.stamina / p.maxStamina, '#67e8f9', `STAMINA ${p.stamina}/${p.maxStamina}`); y += 30;
  text(ctx, `PACK [F]Flare x${p.flare}  [P]Piton x${p.piton}  [R]Ration x${p.ration}`, x, y, 16, INK); y += 26;
  const foes = region.foes.filter((f) => f.hp > 0);
  if (foes.length) {
    text(ctx, 'ENCOUNTER — intents telegraphed', x, y, 15, GOLD); y += 21;
    for (const foe of foes.slice(0, 2)) {
      y = wrap(ctx, `${foe.glyph} ${foe.name} HP${foe.hp} ${foe.intent}: ${INTENTS[foe.intent].hint}`,
        x, y, 14, 350, foe.color, 18);
    }
  } else {
    text(ctx, 'No foes here. Breathe.', x, y, 15, DIM); y += 21;
  }
}

function drawMapOverview(ctx, state) {
  box(ctx, MAP_X, MAP_Y, W * CW, H * CH, '#0d1830');
  text(ctx, 'THE PASS — 9 CONNECTED REGIONS (snake 1>2>...>9)', MAP_X + 16, MAP_Y + 24, 21, GOLD);
  const bw = 256, bh = 138, gx = MAP_X + 14, gy = MAP_Y + 48;
  // Snake connectors first, so region boxes draw cleanly over them.
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const [r1, c1] = REGION_POS[i], [r2, c2] = REGION_POS[i + 1];
    ctx.beginPath();
    ctx.moveTo(gx + c1 * (bw + 12) + bw / 2, gy + r1 * (bh + 12) + bh / 2);
    ctx.lineTo(gx + c2 * (bw + 12) + bw / 2, gy + r2 * (bh + 12) + bh / 2);
    ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const [row, col] = REGION_POS[i];
    const x = gx + col * (bw + 12), y = gy + row * (bh + 12);
    const here = state.region === i + 1;
    const isQuest = state.quest.region === i + 1;
    box(ctx, x, y, bw, bh, here ? '#2b2108' : '#101c33', here ? GOLD : '#33517d');
    text(ctx, `${i + 1}`, x + 24, y + 28, 34, here ? GOLD : INK, 'center');
    wrap(ctx, state.regions[i].name, x + 52, y + 24, 17, bw - 62, INK, 21);
    text(ctx, REGION_DANGER[i], x + 14, y + 78, 15, '#fb923c');
    const marks = [];
    if (here) marks.push('@ YOU ARE HERE');
    if (isQuest) marks.push(`${state.quest.glyph} QUEST HERE`);
    for (const item of state.regions[i].pickups)
      if (!item.taken) marks.push(`${item.glyph} ${item.name}`);
    if (state.regions[i].changed) marks.push('A AVALANCHE');
    text(ctx, marks.join('   ') || (state.regions[i].visited ? 'visited' : 'unseen'),
      x + 14, y + 108, 15, here ? GOLD : '#7ee787');
  }
}

function drawOutcome(ctx, state) {
  box(ctx, MAP_X, MAP_Y, W * CW, H * CH, '#0d1830', GOLD);
  const won = state.outcome === 'won';
  const art = [
    '        /\\            /\\',
    '       /  \\    @     /  \\',
    '      / /\\ \\  /|\\   / /\\ \\',
    '     / /  \\ \\/ | \\ / /  \\ \\',
    '    /_/____\\_\\_|_/_/____\\_\\',
  ];
  art.forEach((line, i) =>
    text(ctx, line, MAP_X + (W * CW) / 2, MAP_Y + 52 + i * 30, 26, '#6f93bd', 'center'));
  text(ctx, won ? 'YOU CAME HOME OVER THE NINTH PASS' : 'THE MOUNTAIN KEEPS YOU',
    MAP_X + (W * CW) / 2, MAP_Y + 232, 34, won ? '#7ee787' : '#ff7b72', 'center');
  const lines = [
    `Outcome: ${won ? 'QUEST COMPLETE — returned alive' : 'DEATH ends the run'} · Seed ${state.seed}`,
    `Quest: ${state.quest.title} (${state.quest.complete ? 'done' : 'unfinished'})`,
    `Region reached: ${state.region}/9 ${currentRegion(state).name} · Turns: ${state.turn} · Foes down: ${state.kills}`,
    `Gear carried: ${state.player.gear.join(', ') || 'none'}`,
    `HP ${Math.max(0, state.player.hp)}/${state.player.maxHp}   Phase: ${state.phase}`,
    'Press N for a new seeded pass.',
  ];
  lines.forEach((line, i) =>
    text(ctx, line, MAP_X + (W * CW) / 2, MAP_Y + 282 + i * 34, 20, INK, 'center'));
}

export function draw(ctx, state) {
  ctx.fillStyle = '#0a0f1c';
  ctx.fillRect(0, 0, 1280, 800);
  // Title bar.
  text(ctx, 'THE NINTH PASS', 16, 30, 32, GOLD);
  text(ctx, 'an original ASCII roguelike — When the Mountain Calls', 330, 32, 18, DIM);
  text(ctx, `SEED ${state.seed} · TURN ${state.turn} · REGION ${state.region}/9`,
    1264, 30, 19, INK, 'right');
  if (state.outcome) drawOutcome(ctx, state);
  else if (state.showMap) drawMapOverview(ctx, state);
  else drawGrid(ctx, state);
  drawPanel(ctx, state);
  // Bottom strip: legend, log, the tactical choice, controls, credits.
  const y0 = MAP_Y + H * CH + 14;
  box(ctx, MAP_X, y0, 1252, 800 - y0 - 10);
  let y = y0 + 20;
  text(ctx, TILE_LEGEND, MAP_X + 14, y, 16, DIM); y += 26;
  for (const line of state.log.slice(-3)) {
    text(ctx, '> ' + line, MAP_X + 14, y, 17, INK); y += 24;
  }
  const foes = currentRegion(state).foes.filter((f) => f.hp > 0);
  if (foes.length && !state.outcome && !state.showMap)
    text(ctx, 'CHOICE: bump = hit · Space brace halves CHARGE · F flare cancels intents · ^ +1 dmg · : -1 taken · fleeing foe = free ration',
      MAP_X + 14, y, 16, GOLD);
  else
    text(ctx, 'Find gear before its danger: Lantern>dark, Crampons>ice, Rope>chasm. Then quest, then home — the pass changes behind you.',
      MAP_X + 14, y, 16, GOLD);
  y += 26;
  text(ctx, 'WASD move+attack · Space brace · F/P/R gear · M map · N new seed',
    MAP_X + 14, y, 16, DIM);
  text(ctx, 'Credits: original ASCII art & code — no external assets.',
    1264, y, 15, '#7ee787', 'right');
}
