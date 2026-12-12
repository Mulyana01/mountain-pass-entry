// main.js — run orchestration: keyboard turns, terrain consequences,
// region travel, gear pickups, the quest objective, the changed
// return pass, and death/victory ending the run with its outcome.

import { buildWorld, changePass, currentRegion, tileAt, TILE, WALKABLE } from './world.js';
import { attackFoe, foeAt, foeTurn, rollIntents, useGear } from './combat.js';
import { combatRng } from './random.js';
import { bindKeys } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);

let seed = Number(params.get('seed')) || 7;
let state, rng;

function say(line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.shift();
}

function newRun(nextSeed) {
  seed = nextSeed;
  state = buildWorld(seed);
  rng = combatRng(seed);
  state.objectiveHp = state.quest.id === 'beast' ? 8 : state.quest.id === 'curse' ? 4 : 1;
  rollIntents(state, rng);
  const shot = params.get('shot');
  if (shot) stageShot(state, shot, rng);
  render();
}

function render() {
  draw(ctx, state);
  const region = currentRegion(state);
  status.textContent =
    `Seed ${state.seed}, region ${state.region} of 9 ${region.name}, ` +
    `HP ${state.player.hp}, turn ${state.turn}. ${state.log[state.log.length - 1] || ''}`;
}

function endTurn() {
  state.turn++;
  foeTurn(state, rng);
  // The return storm grinds stamina down: dawdling home is dangerous.
  if (state.phase === 'RETURN' && state.turn % 6 === 0 && state.player.stamina > 0) {
    state.player.stamina--;
    say('Storm wind saps your stamina (-1). Keep moving home.');
  }
  if (state.player.hp <= 0 && !state.outcome) {
    state.player.hp = 0;
    state.outcome = 'dead';
    say('You fall in the snow. Death ends the run.');
  }
  render();
}

function completeQuest() {
  state.quest.complete = true;
  say(state.quest.done);
  changePass(state, rng);
  say('THE PASS CHANGES: avalanche behind you, storm rising. Get home!');
}

function hitObjective() {
  const p = state.player;
  if (p.stamina <= 0) { say('Winded! Brace (Space) or eat (R) first.'); return; }
  p.stamina--;
  if (state.quest.id === 'relic') {
    say('You lift the Sun Relic. It is warm as a held coal.');
    completeQuest();
    return;
  }
  state.objectiveHp -= 2;
  if (state.objectiveHp <= 0) { completeQuest(); return; }
  if (state.quest.id === 'beast') {
    p.hp -= 2;
    say(`The Pass Beast rakes you for 2. Its nerve is breaking (HP ${state.objectiveHp}).`);
  } else {
    say(`The Curse Stone cracks (HP ${state.objectiveHp}). Hit it again.`);
  }
}

function travel(region, tile, x) {
  // Stepping on a pass exit crosses into the neighbouring region.
  if (tile === TILE.EXIT && x === region.exit.x && state.region < 9) {
    state.region++;
    const next = currentRegion(state);
    next.visited = true;
    state.player.x = next.entry.x + 1;
    state.player.y = next.entry.y;
    rollIntents(state, rng);
    say(`Region ${state.region}/9: ${next.name}.${next.dark ? ' It is DARK here.' : ''}`);
    if (next.changed) say('Avalanche rubble has sealed parts of this trail!');
    return true;
  }
  if (tile === TILE.EXIT && x === region.entry.x && state.region > 1) {
    state.region--;
    const prev = currentRegion(state);
    state.player.x = prev.exit.x - 1;
    state.player.y = prev.exit.y;
    rollIntents(state, rng);
    say(`Back to Region ${state.region}/9: ${prev.name}.`);
    if (prev.changed) say('The pass has changed here: rubble (A) blocks old ground.');
    return true;
  }
  if (tile === TILE.TRAILHEAD) {
    if (state.quest.complete) {
      state.outcome = 'won';
      say('The Trailhead. You came home over the ninth pass.');
    } else {
      say('The trail home. Not yet — the quest still calls upward.');
    }
    return true;
  }
  return false;
}

function move(dx, dy) {
  const region = currentRegion(state);
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const foe = foeAt(region, nx, ny);
  if (foe) { if (attackFoe(state, foe, rng)) endTurn(); else render(); return; }
  if (region.objective && !state.quest.complete &&
      region.objective.x === nx && region.objective.y === ny) {
    hitObjective();
    endTurn();
    return;
  }
  const tile = tileAt(region, nx, ny);
  if (tile === TILE.WALL) { say('Cliff face. No way through.'); render(); return; }
  if (tile === TILE.RUBBLE) { say('Avalanche rubble (A). The old trail is sealed — go around.'); render(); return; }
  if (tile === TILE.CHASM) {
    if (!p.gear.includes('rope')) {
      say('A chasm (X)! Without the Climbing Rope (Region 6) you cannot cross.');
      render(); return;
    }
    if (p.stamina < 2) { say('Too winded to rope across. Brace or eat first.'); render(); return; }
    p.stamina -= 2;
    say('You rope across the chasm (-2 stamina).');
  } else if (!WALKABLE.has(tile)) { render(); return; }

  p.x = nx; p.y = ny;
  if (tile === TILE.SCREE && p.stamina > 0) {
    p.stamina--;
    say('Scree slides underfoot (-1 stamina).');
  }
  // Ice without crampons: you slide on and may fall. Gear gates danger.
  if (tile === TILE.ICE && !p.gear.includes('crampons') && p.anchored === 0) {
    const sx = p.x + dx, sy = p.y + dy;
    if (WALKABLE.has(tileAt(region, sx, sy)) && !foeAt(region, sx, sy)) {
      p.x = sx; p.y = sy;
      say('Ice! No crampons — you slide a tile further.');
    }
    if (rng.chance(0.4)) { p.hp -= 1; say('You fall hard on the ice (-1 HP). Crampons would prevent this.'); }
  }
  if (tile === TILE.HIGH) say('High ground (^): +1 damage dealt, -1 taken.');
  if (tile === TILE.CHOKE) say('Narrow choke (:): -1 damage taken here.');

  for (const item of region.pickups) {
    if (!item.taken && item.x === p.x && item.y === p.y) {
      item.taken = true;
      p.gear.push(item.id);
      say(`GEAR FOUND: ${item.name} (${item.glyph}) — opens ${item.opens}.`);
    }
  }
  if (region.shrine && Math.abs(region.shrine.x - p.x) + Math.abs(region.shrine.y - p.y) <= 1)
    say(state.clue);
  travel(region, tileAt(region, p.x, p.y), p.x);
  endTurn();
}

bindKeys((action) => {
  if (action.type === 'new') { newRun(seed + 1); return; }
  if (state.outcome) return;
  if (action.type === 'map') { state.showMap = !state.showMap; render(); return; }
  if (state.showMap) state.showMap = false;
  if (action.type === 'move') move(action.dx, action.dy);
  else if (action.type === 'gear') {
    if (useGear(state, action.id)) endTurn(); else render();
  }
});

newRun(seed);
