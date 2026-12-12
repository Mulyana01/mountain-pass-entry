// shots.js — deterministic staged scenes for screenshots (?shot=...).
// Each scene puts the real game state into a moment worth showing —
// a tactical encounter, the 9-region map, the changed return pass,
// the run's outcome — and the normal renderer draws it. No mock-ups.

import { TILE, changePass } from './world.js';

// Put the player and foes on clear ground near a region's centre,
// with the terrain that makes the choice visible.
function stageEncounter(state, regionN) {
  const region = state.regions[regionN - 1];
  state.region = regionN;
  region.visited = true;
  const cx = 14, cy = 8;
  for (let y = cy - 3; y <= cy + 3; y++)
    for (let x = cx - 6; x <= cx + 7; x++) region.grid[y][x] = TILE.SNOW;
  region.grid[cy][cx] = TILE.HIGH;        // @ on high ground: +1 dmg
  region.grid[cy + 1][cx + 3] = TILE.ICE; // yeti slipping on ice
  region.grid[cy - 2][cx - 3] = TILE.CHOKE;
  region.grid[cy + 2][cx - 2] = TILE.SCREE;
  region.grid[cy - 2][cx + 5] = TILE.ICE;
  region.grid[cy + 2][cx + 6] = TILE.ICE;
  state.player.x = cx; state.player.y = cy;
  region.foes = [
    { glyph: 'w', name: 'snow wolf', hp: 4, maxHp: 4, dmg: 2, color: '#ffd166',
      x: cx + 2, y: cy - 2, intent: 'CHARGE', home: regionN },
    { glyph: 'y', name: 'yeti brute', hp: 7, maxHp: 8, dmg: 3, color: '#ff7b72',
      x: cx + 3, y: cy + 1, intent: 'BLOCK', home: regionN },
    { glyph: 'r', name: 'ridge raven', hp: 2, maxHp: 3, dmg: 1, color: '#c792ff',
      x: cx - 4, y: cy - 2, intent: 'FLEE', home: regionN },
  ];
}

export function stageShot(state, shot, rng) {
  const p = state.player;
  if (shot === 'cover') {
    stageEncounter(state, 5);
    p.gear = ['lantern', 'crampons'];
    p.hp = 11; p.stamina = 5; state.turn = 47;
    state.log = [
      'Wolf telegraphs CHARGE>3. Yeti BLOCKS on ice. Raven will FLEE.',
      'You stand on ^ high ground: hit the yeti (+1, slipping +1),',
      'brace the charge, flare both, or step to the : choke?',
    ];
  } else if (shot === 'map') {
    state.region = 5;
    state.regions.forEach((r, i) => { r.visited = i < 5; });
    p.gear = ['lantern'];
    p.hp = 12; state.turn = 32; state.showMap = true;
    state.log = [
      'Nine regions, one snake of a pass. Gear road before danger:',
      'Lantern for the dark, Crampons for ice, Rope for the chasm.',
      'The clue is true. The quest waits deep. Plan the climb.',
    ];
  } else if (shot === 'return') {
    state.quest.complete = true;
    state.regions.forEach((r, i) => { r.visited = i < 8; });
    state.region = 8;
    changePass(state, rng);
    stageEncounter(state, 3);
    const region = state.regions[2];
    region.changed = true;
    for (let i = 0; i < 7; i++) region.grid[4 + i][20 - i] = TILE.RUBBLE;
    region.grid[5][9] = TILE.RUBBLE; region.grid[11][18] = TILE.RUBBLE;
    region.foes[0].storm = true;
    p.gear = ['lantern', 'crampons', 'rope'];
    p.hp = 9; p.stamina = 4; state.turn = 118;
    state.log = [
      'Quest done — and the pass CHANGED behind you.',
      'Avalanche rubble (A) seals the old trail; storm foes wake.',
      'Same regions, new road home. Reach the Trailhead (<) alive.',
    ];
  } else if (shot === 'end') {
    state.quest.complete = true;
    state.phase = 'RETURN';
    state.region = 1;
    p.gear = ['lantern', 'crampons', 'rope'];
    p.hp = 6; p.stamina = 3; state.turn = 136; state.kills = 7;
    state.outcome = 'won';
    state.log = ['Home. The ninth pass lets you go — this seed, anyway.'];
  }
  // Gear already carried is not still lying in the snow.
  for (const region of state.regions)
    for (const item of region.pickups)
      if (p.gear.includes(item.id)) item.taken = true;
}
