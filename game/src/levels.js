// levels.js — the difficulty ladder. Each level grows the maze and adds
// one new reason to think: a locked door, then portals, then traps and
// bombs, so harder always means a new decision, not just more corridors.

export const LEVEL_LADDER = [
  { name: 'First Lantern', width: 21, height: 15, loops: 3, lockedDoor: false, portals: false, traps: 0, gems: 4, bombPickups: 0, startBombs: 0 },
  { name: 'The Brass Key', width: 25, height: 17, loops: 4, lockedDoor: true, portals: false, traps: 2, gems: 5, bombPickups: 0, startBombs: 0 },
  { name: 'Twin Moons', width: 29, height: 19, loops: 5, lockedDoor: true, portals: true, traps: 4, gems: 6, bombPickups: 1, startBombs: 1 },
  { name: 'Spike Hollow', width: 33, height: 21, loops: 6, lockedDoor: true, portals: true, traps: 7, gems: 7, bombPickups: 1, startBombs: 1 },
  { name: 'The Deep Gate', width: 37, height: 23, loops: 8, lockedDoor: true, portals: true, traps: 10, gems: 8, bombPickups: 2, startBombs: 2 },
];

export function levelSpecFor(levelNumber) {
  if (levelNumber <= LEVEL_LADDER.length) return LEVEL_LADDER[levelNumber - 1];
  // Beyond the ladder the maze keeps growing a step at a time.
  const extra = levelNumber - LEVEL_LADDER.length;
  const base = LEVEL_LADDER[LEVEL_LADDER.length - 1];
  return {
    ...base,
    name: 'Lanterndeep ' + levelNumber,
    width: Math.min(45, base.width + extra * 2),
    height: Math.min(29, base.height + extra),
    traps: base.traps + extra * 2,
    gems: base.gems + extra,
  };
}

export function parTimeSeconds(maze, levelNumber) {
  // Par assumes a brisk walk along the solution with one detour for the key.
  const keyDetour = maze.key ? 26 : 0;
  return Math.round((maze.solutionLength + keyDetour) * 0.42 + levelNumber * 4);
}

export function objectiveText(state) {
  if (state.phase === 'won') return 'Gate reached — the lantern burns brighter.';
  if (state.maze.door && !state.doorOpen && !state.hasKey) return 'Find the brass key, then open the locked door.';
  if (state.maze.door && !state.doorOpen && state.hasKey) return 'Key in hand — unlock the door on the way to the gate.';
  return 'Reach the glowing gate before par time runs out.';
}
