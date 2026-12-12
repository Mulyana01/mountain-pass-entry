// combat.js — ordinary encounters with a real tactical choice.
// Every foe telegraphs its INTENT before you act (CHARGE / BLOCK /
// FLEE / STALK), terrain bends the numbers (high ground ^, choke :,
// ice ~), and limited gear actions (flare, piton, ration, brace)
// change how the same fight ends. Bump-attack is only one option.

import { TILE, WALKABLE, currentRegion, tileAt } from './world.js';

export const INTENTS = {
  CHARGE: { label: 'CHARGE', hint: 'rushes, hits hard: brace/sidestep/flare' },
  BLOCK: { label: 'BLOCK', hint: 'halves hits, counters: wait or use ice' },
  FLEE: { label: 'FLEE', hint: 'runs: corner it for a ration' },
  STALK: { label: 'STALK', hint: 'creeps in, small bite: strike first' },
  STUNNED: { label: 'STUNNED', hint: 'blinded by flare — free turn' },
};

export function foeAt(region, x, y) {
  return region.foes.find((f) => f.hp > 0 && f.x === x && f.y === y);
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.shift();
}

// Roll each living foe's next intent. Wounded foes often flee;
// brutes love to charge; everything is readable before you move.
export function rollIntents(state, rng) {
  for (const foe of currentRegion(state).foes) {
    if (foe.hp <= 0) continue;
    if (foe.intent === 'STUNNED') { foe.intent = 'STALK'; continue; }
    const r = rng.next();
    if (foe.hp <= 2 && r < 0.45) foe.intent = 'FLEE';
    else if (r < 0.38) foe.intent = 'CHARGE';
    else if (r < 0.62) foe.intent = 'BLOCK';
    else foe.intent = 'STALK';
  }
}

// Damage you deal, bent by terrain and the foe's intent.
export function playerDamage(state, foe) {
  const region = currentRegion(state);
  let dmg = 2;
  const notes = [];
  if (tileAt(region, state.player.x, state.player.y) === TILE.HIGH) { dmg += 1; notes.push('high ground +1'); }
  if (tileAt(region, foe.x, foe.y) === TILE.ICE) { dmg += 1; notes.push('foe slipping on ice +1'); }
  if (foe.intent === 'BLOCK') { dmg = Math.max(1, Math.floor(dmg / 2)); notes.push('blocked: halved'); }
  return { dmg, notes };
}

// Damage you take, bent by brace, choke, piton anchor and storm.
export function incomingDamage(state, foe, base) {
  const region = currentRegion(state);
  let dmg = base;
  const notes = [];
  if (state.player.braced) { dmg = Math.ceil(dmg / 2); notes.push('braced: halved'); }
  if (tileAt(region, state.player.x, state.player.y) === TILE.CHOKE) { dmg -= 1; notes.push('choke -1'); }
  if (tileAt(region, state.player.x, state.player.y) === TILE.HIGH) { dmg -= 1; notes.push('high ground -1'); }
  if (state.player.anchored > 0) { dmg -= 1; notes.push('piton anchor -1'); }
  return { dmg: Math.max(0, dmg), notes };
}

export function attackFoe(state, foe, rng) {
  const p = state.player;
  if (p.stamina <= 0) { say(state, 'Winded! Brace (Space) or eat (R) before you can swing.'); return false; }
  p.stamina -= 1;
  const { dmg, notes } = playerDamage(state, foe);
  foe.hp -= dmg;
  say(state, `You hit the ${foe.name} for ${dmg}${notes.length ? ' (' + notes.join(', ') + ')' : ''}.`);
  if (foe.hp <= 0) {
    state.kills++;
    say(state, `The ${foe.name} is down. The pass is quieter.`);
    if (rng.chance(0.4)) { p.ration++; say(state, 'It dropped a ration (+1 R).'); }
  } else if (foe.intent === 'BLOCK') {
    const counter = incomingDamage(state, foe, 1);
    p.hp -= counter.dmg;
    say(state, `It counters through the block for ${counter.dmg}.`);
  }
  return true;
}

// Limited gear actions: each spends a turn, each rewrites the fight.
export function useGear(state, id) {
  const p = state.player;
  if (id === 'flare') {
    if (p.flare <= 0) { say(state, 'No flares left.'); return false; }
    p.flare--;
    let blinded = 0;
    for (const foe of currentRegion(state).foes)
      if (foe.hp > 0) { foe.intent = 'STUNNED'; blinded++; }
    say(state, `FLARE! ${blinded} foe(s) blinded — every intent cancelled.`);
    return true;
  }
  if (id === 'piton') {
    if (p.piton <= 0) { say(state, 'No pitons left.'); return false; }
    p.piton--;
    p.anchored = 3;
    say(state, 'Piton hammered in: anchored 3 turns (no slide, -1 damage).');
    return true;
  }
  if (id === 'ration') {
    if (p.ration <= 0) { say(state, 'No rations left.'); return false; }
    p.ration--;
    p.hp = Math.min(p.maxHp, p.hp + 4);
    p.stamina = p.maxStamina;
    say(state, 'You eat. +4 HP, stamina restored.');
    return true;
  }
  if (id === 'brace') {
    p.braced = true;
    p.stamina = Math.min(p.maxStamina, p.stamina + 2);
    say(state, 'You brace behind your pack (+2 stamina, next hit halved).');
    return true;
  }
  return false;
}

function stepToward(region, foe, tx, ty, away = false) {
  const dx = Math.sign(tx - foe.x) * (away ? -1 : 1);
  const dy = Math.sign(ty - foe.y) * (away ? -1 : 1);
  const tries = Math.abs(tx - foe.x) > Math.abs(ty - foe.y)
    ? [[dx, 0], [0, dy], [0, -dy]] : [[0, dy], [dx, 0], [-dx, 0]];
  for (const [mx, my] of tries) {
    if (mx === 0 && my === 0) continue;
    const nx = foe.x + mx, ny = foe.y + my;
    if (WALKABLE.has(tileAt(region, nx, ny)) && !foeAt(region, nx, ny)) {
      foe.x = nx; foe.y = ny; return true;
    }
  }
  return false;
}

// Foes act on the intent they telegraphed. Then new intents roll.
export function foeTurn(state, rng) {
  const region = currentRegion(state);
  const p = state.player;
  for (const foe of region.foes) {
    if (foe.hp <= 0 || p.hp <= 0) continue;
    const dist = Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y);
    if (foe.intent === 'STUNNED') continue;
    if (foe.intent === 'FLEE') {
      if (!stepToward(region, foe, p.x, p.y, true) && dist <= 1) {
        foe.hp = 0; p.ration++;
        say(state, `Cornered, the ${foe.name} drops a ration and bolts.`);
      }
      continue;
    }
    if (foe.intent === 'BLOCK') continue; // holds ground, counters only
    const steps = foe.intent === 'CHARGE' ? 2 : 1;
    for (let s = 0; s < steps; s++) {
      if (Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y) <= 1) break;
      stepToward(region, foe, p.x, p.y);
    }
    if (Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y) <= 1) {
      const base = foe.intent === 'CHARGE' ? foe.dmg + 1 : foe.dmg;
      const { dmg, notes } = incomingDamage(state, foe, base);
      p.hp -= dmg;
      say(state, `The ${foe.name} ${foe.intent === 'CHARGE' ? 'CHARGES' : 'bites'} for ${dmg}${notes.length ? ' (' + notes.join(', ') + ')' : ''}.`);
      // A charge knocks you back unless anchored or braced.
      if (foe.intent === 'CHARGE' && p.anchored === 0 && !p.braced) {
        const kx = p.x + Math.sign(p.x - foe.x), ky = p.y + Math.sign(p.y - foe.y);
        if (WALKABLE.has(tileAt(region, kx, ky))) { p.x = kx; p.y = ky; say(state, 'Knocked back a step!'); }
      }
    }
  }
  p.braced = false;
  if (p.anchored > 0) p.anchored--;
  rollIntents(state, rng);
}
