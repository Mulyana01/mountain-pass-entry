# The Ninth Pass

[![Bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mulyana01/mountain-pass-entry/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Mulyana01/mountain-pass-entry/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original ASCII roguelike. A seeded mountain pass of **nine connected regions**,
one adventurer (`@`), and exactly one quest per seed: recover the relic, break the
curse, or drive out the beast. A shrine carves a **true clue** naming where the
quest waits and the gear road to it — Lantern for the dark hollow, Crampons for the
icefall, Climbing Rope for the chasm. Gear found in the pass gates its dangers.
Finish the quest and the pass **changes behind you**: avalanche rubble seals the old
trail, storm foes wake, and you must walk home through a different mountain.
Death ends the run, and the outcome is reported.

Ordinary encounters are tactical, not bump-and-pray: every foe telegraphs its
**intent** (CHARGE / BLOCK / FLEE / STALK) before you act, terrain bends the
numbers (high ground `^` +1 damage, choke `:` -1 taken, ice `~` makes foes slip),
and limited gear actions — flare, piton, ration, brace — rewrite how a fight ends.

Entry for the make.fun bounty **[When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)**.

## How to play

- **WASD / Arrow keys** (QEZC diagonals) — move one tile per turn; bump a foe to attack
- **Space** — brace: next hit halved, +2 stamina
- **F** — flare: blind every foe here, all intents cancelled (limited)
- **P** — piton: anchor 3 turns, no sliding or knockback, -1 damage taken (limited)
- **R** — ration: +4 HP, full stamina (limited; fleeing foes drop more)
- **M** — the 3x3 pass map: nine regions, quest, gear, where you are
- **N** — new run on the next seed (`?seed=N` in the URL names a run)

The panel always shows seed, region x/9 and name, quest, true clue, gear carried,
HP/stamina and turn. Credits: original ASCII art and code made for this game —
no external asset packs, no network requests.

## Run locally

```bash
node serve.ts
# open http://localhost:8080/
```

Static files under `game/`, no build step, plays offline in desktop Chrome.
Source is split by job: `random.js` (seeded RNG), `world.js` (nine regions +
the changed return), `quests.js` (quest, true clue, gear), `combat.js`
(telegraphed intents, terrain, gear actions), `render.js` (ASCII canvas +
panel), `input.js` (keyboard turns), `shots.js` (screenshot scenes),
`main.js` (run orchestration).
