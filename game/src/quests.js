// quests.js — the one quest a seed sets, its true clue, and the gear
// chain that gates the dangerous regions. The clue is generated from
// where the objective and gear really are, so it never lies.

export const QUEST_KINDS = [
  {
    id: 'relic',
    glyph: 'R',
    title: 'RECOVER THE RELIC',
    goal: 'Take the Sun Relic (R), then return alive to the Trailhead.',
    done: 'Relic in your pack. The pass knows. Get home.',
  },
  {
    id: 'curse',
    glyph: 'C',
    title: 'BREAK THE CURSE',
    goal: 'Shatter the Curse Stone (C), then return alive to the Trailhead.',
    done: 'The curse breaks like thin ice. Get home.',
  },
  {
    id: 'beast',
    glyph: 'B',
    title: 'DRIVE OUT THE BEAST',
    goal: 'Drive the Pass Beast (B) from its lair, then return alive.',
    done: 'The beast flees into the storm. Get home.',
  },
];

// Gear found in the pass. Each piece opens one kind of danger:
// without it that terrain hurts, blinds or stops you outright.
export const GEAR = [
  { id: 'lantern', glyph: 'L', name: 'Lantern', opens: 'dark: see far' },
  { id: 'crampons', glyph: 'K', name: 'Crampons', opens: 'ice ~: no slide' },
  { id: 'rope', glyph: 'O', name: 'Climbing Rope', opens: 'chasm X: cross' },
];

// Limited-use gear actions for ordinary encounters.
export const CONSUMABLES = [
  { id: 'flare', key: 'F', name: 'Flare', use: 'blind every foe here: intents cancelled' },
  { id: 'piton', key: 'P', name: 'Piton', use: 'anchor 3 turns: no slide, -1 damage taken' },
  { id: 'ration', key: 'R', name: 'Ration', use: 'eat: +4 HP, full stamina' },
];

// Pick the seed's single quest and objective region (8 or 9, deep in).
export function makeQuest(rng) {
  const kind = QUEST_KINDS[rng.int(0, QUEST_KINDS.length - 1)];
  const region = rng.chance(0.5) ? 8 : 9;
  return { ...kind, region, complete: false };
}

// The true clue, carved on a shrine in region 2. It names the real
// objective region and the real gear the road there demands.
export function trueClue(quest, regionNames, gearRegions) {
  const where = `Region ${quest.region} ${regionNames[quest.region - 1]}`;
  const gear = gearRegions.map((g) => `${g.name} R${g.region}`).join(' > ');
  return `${quest.title} in ${where}. Gear road: ${gear}.`;
}
