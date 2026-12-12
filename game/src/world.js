// world.js — builds the seeded mountain pass: nine connected regions
// in a 3x3 snake, each an ASCII tile grid with its own terrain danger,
// gear pickups, clue shrine, quest objective and ordinary foes.
// Also owns the return-journey change: when the quest is done the pass
// turns — avalanche rubble seals old trails and fresh foes wake.

import { makeRng } from './random.js';
import { GEAR, makeQuest, trueClue } from './quests.js';

export const W = 30; // tiles across one region
export const H = 16; // tiles down one region

// Region 1..9 snake up the 3x3 grid (row, col), trailhead to summit.
export const REGION_POS = [
  [2, 0], [2, 1], [2, 2],
  [1, 2], [1, 1], [1, 0],
  [0, 0], [0, 1], [0, 2],
];
export const REGION_NAMES = [
  'Trailhead Pines', 'Frozen Tarn', 'Scree Steps',
  'Lantern Hollow', 'Wind Col', 'Icefall',
  'Chasm Bridge', 'Shrine of the Ninth Bell', 'Summit Teeth',
];
// The danger each region is known for (shown on the map overview).
export const REGION_DANGER = [
  'safe start', 'clue shrine', 'scree, lantern',
  'DARK: need Lantern', 'wind, crampons', 'ICE: need Crampons',
  'CHASM: need Rope', 'the objective may wait', 'the objective may wait',
];
// Gear placement: always found before the danger it opens.
const GEAR_REGION = { lantern: 3, crampons: 5, rope: 6 };

export const TILE = {
  WALL: '#', SNOW: '.', SCREE: ',', ICE: '~', HIGH: '^',
  CHOKE: ':', CHASM: 'X', RUBBLE: 'A', EXIT: '+', TRAILHEAD: '<',
};
export const WALKABLE = new Set(['.', ',', '~', '^', ':', '+', '<']);

const FOE_KINDS = [
  { glyph: 'w', name: 'snow wolf', hp: 4, dmg: 2, color: '#ffd166' },
  { glyph: 'r', name: 'ridge raven', hp: 3, dmg: 1, color: '#c792ff' },
  { glyph: 'y', name: 'yeti brute', hp: 8, dmg: 3, color: '#ff7b72' },
  { glyph: 's', name: 'snow serpent', hp: 5, dmg: 2, color: '#7ee787' },
];

function blankGrid(fill) {
  return Array.from({ length: H }, () => Array(W).fill(fill));
}

// Carve a guaranteed walkable corridor from entry to exit so every
// region can always be crossed; scatter then decorates around it.
function carveCorridor(rng, grid, from, to) {
  let { x, y } = from;
  const path = [{ x, y }];
  while (x !== to.x || y !== to.y) {
    if (x !== to.x && (y === to.y || rng.chance(0.6))) x += Math.sign(to.x - x);
    else y += Math.sign(to.y - y);
    // Wander a little so the trail feels like a mountain path.
    if (rng.chance(0.25)) y = Math.max(1, Math.min(H - 2, y + rng.int(-1, 1)));
    grid[y][x] = TILE.SNOW;
    path.push({ x, y });
  }
  return path;
}

function scatter(rng, grid, glyph, count, onPathOk = false) {
  let placed = 0, guard = 0;
  while (placed < count && guard++ < 400) {
    const x = rng.int(1, W - 2), y = rng.int(1, H - 2);
    if (grid[y][x] !== TILE.SNOW && !(onPathOk && grid[y][x] === TILE.SCREE)) continue;
    grid[y][x] = glyph;
    placed++;
  }
}

function buildRegion(rng, index, quest) {
  const n = index + 1;
  const grid = blankGrid(TILE.WALL);
  // Interior starts as snow, then rock clusters close it in.
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) grid[y][x] = TILE.SNOW;
  scatter(rng, grid, TILE.WALL, 26 + index * 2);

  // Exits: back to region n-1 (west-ish) and on to n+1 (east-ish),
  // placed on the side the snake actually travels.
  const entry = { x: 1, y: rng.int(3, H - 4) };
  const exit = { x: W - 2, y: rng.int(3, H - 4) };
  const path = carveCorridor(rng, grid, entry, exit);
  grid[entry.y][entry.x] = n === 1 ? TILE.TRAILHEAD : TILE.EXIT;
  if (n < 9) grid[exit.y][exit.x] = TILE.EXIT;

  // Terrain character per region: the tactical ground of encounters.
  scatter(rng, grid, TILE.HIGH, 5);            // ^ high ground: +1 dmg dealt
  scatter(rng, grid, TILE.CHOKE, 4);           // : narrow choke: -1 dmg taken
  if (n >= 3) scatter(rng, grid, TILE.SCREE, 10); // , scree: costs stamina
  if (n === 2 || n >= 6) scatter(rng, grid, TILE.ICE, n === 6 ? 34 : 8); // ~ ice
  if (n === 7) {
    // A chasm band across the whole region: rope or nothing.
    const cx = rng.int(12, 17);
    for (let y = 1; y < H - 1; y++) { grid[y][cx] = TILE.CHASM; grid[y][cx + 1] = TILE.CHASM; }
  }

  const region = {
    n, name: REGION_NAMES[index], grid, entry, exit,
    dark: n === 4, foes: [], pickups: [], visited: n === 1, changed: false,
  };

  // Gear pickup, on or near the trail so it is findable.
  for (const gear of GEAR) {
    if (GEAR_REGION[gear.id] === n) {
      const spot = path[rng.int(3, path.length - 4)];
      region.pickups.push({ ...gear, x: spot.x, y: spot.y, taken: false });
    }
  }
  // Clue shrine in region 2, beside the trail.
  if (n === 2) {
    const spot = path[Math.floor(path.length / 2)];
    region.shrine = { x: spot.x, y: Math.max(1, spot.y - 1) };
    grid[region.shrine.y][region.shrine.x] = TILE.SNOW;
  }
  // Quest objective deep in region 8 or 9.
  if (n === quest.region) {
    region.objective = { x: W - 4, y: Math.floor(H / 2), glyph: quest.glyph };
    grid[region.objective.y][region.objective.x] = TILE.SNOW;
    carveCorridor(rng, grid, exit, region.objective);
    grid[exit.y][exit.x] = n < 9 ? TILE.EXIT : TILE.SNOW;
  }
  // Ordinary foes: none at the trailhead, more and tougher higher up.
  const foeCount = n === 1 ? 0 : Math.min(3, 1 + Math.floor((n - 2) / 3) + (rng.chance(0.4) ? 1 : 0));
  for (let i = 0; i < foeCount; i++) {
    const spot = path[rng.int(4, path.length - 3)];
    const kind = FOE_KINDS[Math.min(FOE_KINDS.length - 1, rng.int(0, Math.floor(n / 3)))];
    if (region.foes.some((f) => f.x === spot.x && f.y === spot.y)) continue;
    region.foes.push({
      ...kind, x: spot.x, y: spot.y, maxHp: kind.hp + Math.floor(n / 4),
      hp: kind.hp + Math.floor(n / 4), intent: 'STALK', home: n,
    });
  }
  return region;
}

// Build the whole run state for a seed.
export function buildWorld(seed) {
  const rng = makeRng(seed);
  const quest = makeQuest(rng);
  const regions = REGION_NAMES.map((_, i) => buildRegion(rng, i, quest));
  const gearRegions = GEAR.map((g) => ({ name: g.name, region: GEAR_REGION[g.id] }));
  return {
    seed, quest, regions,
    clue: trueClue(quest, REGION_NAMES, gearRegions),
    region: 1,
    player: {
      x: regions[0].entry.x + 1, y: regions[0].entry.y,
      hp: 14, maxHp: 14, stamina: 6, maxStamina: 6,
      gear: [], flare: 2, piton: 2, ration: 2, anchored: 0, braced: false,
    },
    turn: 0, phase: 'CLIMB', // CLIMB -> RETURN -> DONE
    log: ['The mountain calls. Cross nine regions, do the quest, come home.'],
    kills: 0, outcome: null, showMap: false,
  };
}

export function currentRegion(state) {
  return state.regions[state.region - 1];
}

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return TILE.WALL;
  return region.grid[y][x];
}

// THE PASS CHANGES: once the quest is done, the way home is not the
// way up. Avalanche rubble seals stretches of old trail in every
// visited region, the storm drains stamina, and fresh foes wake.
export function changePass(state, rng) {
  state.phase = 'RETURN';
  for (const region of state.regions) {
    if (!region.visited || region.n === state.region) continue;
    region.changed = true;
    let sealed = 0, guard = 0;
    while (sealed < 9 && guard++ < 200) {
      const x = rng.int(2, W - 3), y = rng.int(1, H - 2);
      const t = region.grid[y][x];
      if (t === TILE.SNOW || t === TILE.SCREE) { region.grid[y][x] = TILE.RUBBLE; sealed++; }
    }
    // A storm-woken foe now hunts the return trail.
    const kind = FOE_KINDS[rng.int(0, 2)];
    let sx = Math.floor(W / 2), sy = Math.floor(H / 2), guard2 = 0;
    while (!WALKABLE.has(region.grid[sy][sx]) && guard2++ < 100) {
      sx = rng.int(2, W - 3); sy = rng.int(1, H - 2);
    }
    region.foes.push({
      ...kind, x: sx, y: sy,
      maxHp: kind.hp + 2, hp: kind.hp + 2, intent: 'CHARGE', home: region.n, storm: true,
    });
  }
}
