import {
  DIFFICULTY_CONFIGS,
  Difficulty,
  Direction,
  GameState,
  Tile,
} from "./types";

export const GRID_SIZE = 4;

export interface MoveResult {
  state: GameState;
  moved: boolean;
  mergedValues: number[];
  decayedCount: number;
}

export interface TickResult {
  state: GameState;
  decayedCount: number;
}

/**
 * Spawns a single tile (90% chance of 2, 10% chance of 4) on a random empty cell
 * using the deterministic PRNG.
 */
function spawnTile(
  tiles: Tile[],
  nextTileId: number,
  prng: () => number,
): { tiles: Tile[]; nextTileId: number } {
  const occupied = new Set(tiles.map((t) => `${t.row},${t.col}`));
  const empty: Array<{ row: number; col: number }> = [];

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      if (!occupied.has(`${row},${col}`)) {
        empty.push({ row, col });
      }
    }
  }

  if (empty.length === 0) {
    return { tiles, nextTileId };
  }

  const pick = empty[Math.floor(prng() * empty.length)];
  const value = prng() < 0.9 ? 2 : 4;

  const newTile: Tile = {
    id: nextTileId,
    value,
    row: pick.row,
    col: pick.col,
    isNew: true,
    isMerged: false,
    justDecayed: false,
    decayRemaining: null,
    decayMax: null,
  };

  return {
    tiles: [...tiles, newTile],
    nextTileId: nextTileId + 1,
  };
}

/**
 * Creates a fresh game state with 2 starting tiles.
 */
export function createInitialState(
  difficulty: Difficulty,
  playerName: string,
  seedDate: string,
  prng: () => number,
): GameState {
  let tiles: Tile[] = [];
  let nextTileId = 1;

  const first = spawnTile(tiles, nextTileId, prng);
  tiles = first.tiles;
  nextTileId = first.nextTileId;

  const second = spawnTile(tiles, nextTileId, prng);
  tiles = second.tiles;
  nextTileId = second.nextTileId;

  const maxTile = tiles.reduce((max, t) => Math.max(max, t.value), 0);

  return {
    tiles,
    score: 0,
    maxTile,
    status: "playing",
    difficulty,
    seedDate,
    playerName,
    moves: [],
    elapsedSeconds: 0,
    nextTileId,
  };
}

/**
 * Checks whether any valid move remains on the board.
 */
export function canMove(tiles: Tile[]): boolean {
  if (tiles.length < GRID_SIZE * GRID_SIZE) return true;

  const grid: (number | null)[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(null),
  );
  for (const t of tiles) {
    grid[t.row][t.col] = t.value;
  }

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const val = grid[r][c];
      if (r + 1 < GRID_SIZE && grid[r + 1][c] === val) return true;
      if (c + 1 < GRID_SIZE && grid[r][c + 1] === val) return true;
    }
  }

  return false;
}

/**
 * Applies a single decay step to a tile that has reached 0.
 */
function decayTile(
  tile: Tile,
  minDecayValue: number,
  decayLimit: number,
): Tile {
  const nextValue = Math.max(2, Math.floor(tile.value / 2));
  const stillDecays = nextValue >= minDecayValue;

  return {
    ...tile,
    value: nextValue,
    justDecayed: true,
    decayRemaining: stillDecays ? decayLimit : null,
    decayMax: stillDecays ? decayLimit : null,
  };
}

/**
 * Applies a directional swipe to the board, handles merges, move-based decay,
 * spawns the next tile, and checks for game over.
 */
export function applyMove(
  state: GameState,
  direction: Direction,
  prng: () => number,
): MoveResult {
  if (state.status !== "playing") {
    return { state, moved: false, mergedValues: [], decayedCount: 0 };
  }

  const config = DIFFICULTY_CONFIGS[state.difficulty];
  const isVertical = direction === "up" || direction === "down";
  const isReverse = direction === "right" || direction === "down";

  // Reset transient animation flags
  const workingTiles: Tile[] = state.tiles.map((t) => ({
    ...t,
    isNew: false,
    isMerged: false,
    justDecayed: false,
  }));

  let moved = false;
  let scoreDelta = 0;
  const mergedValues: number[] = [];
  const nextTiles: Tile[] = [];

  for (let lineIdx = 0; lineIdx < GRID_SIZE; lineIdx++) {
    const line = workingTiles
      .filter((t) => (isVertical ? t.col === lineIdx : t.row === lineIdx))
      .sort((a, b) => {
        const posA = isVertical ? a.row : a.col;
        const posB = isVertical ? b.row : b.col;
        return isReverse ? posB - posA : posA - posB;
      });

    let targetPos = isReverse ? GRID_SIZE - 1 : 0;
    const step = isReverse ? -1 : 1;

    let i = 0;
    while (i < line.length) {
      const current = line[i];
      const next = line[i + 1];

      if (next && current.value === next.value) {
        // Merge current + next into a single tile at targetPos
        const mergedValue = current.value * 2;
        const newRow = isVertical ? targetPos : lineIdx;
        const newCol = isVertical ? lineIdx : targetPos;

        const hasDecay = mergedValue >= config.minDecayValue;
        nextTiles.push({
          ...current,
          value: mergedValue,
          row: newRow,
          col: newCol,
          isMerged: true,
          decayRemaining: hasDecay ? config.decayLimit : null,
          decayMax: hasDecay ? config.decayLimit : null,
        });

        scoreDelta += mergedValue;
        mergedValues.push(mergedValue);
        moved = true;
        i += 2;
      } else {
        // Slide current tile to targetPos
        const newRow = isVertical ? targetPos : lineIdx;
        const newCol = isVertical ? lineIdx : targetPos;

        if (current.row !== newRow || current.col !== newCol) {
          moved = true;
        }

        nextTiles.push({
          ...current,
          row: newRow,
          col: newCol,
        });
        i += 1;
      }

      targetPos += step;
    }
  }

  if (!moved) {
    return { state, moved: false, mergedValues: [], decayedCount: 0 };
  }

  // Apply move-based decay for Easy / Normal
  let decayedCount = 0;
  const afterDecayTiles =
    config.timerMode === "moves"
      ? nextTiles.map((tile) => {
          if (tile.isMerged || tile.decayRemaining === null) return tile;
          const remaining = tile.decayRemaining - 1;
          if (remaining <= 0) {
            decayedCount += 1;
            return decayTile(tile, config.minDecayValue, config.decayLimit);
          }
          return { ...tile, decayRemaining: remaining };
        })
      : nextTiles;

  // Spawn next tile
  const spawned = spawnTile(afterDecayTiles, state.nextTileId, prng);
  const maxTile = spawned.tiles.reduce((max, t) => Math.max(max, t.value), 0);
  const status = canMove(spawned.tiles) ? "playing" : "gameover";

  return {
    state: {
      ...state,
      tiles: spawned.tiles,
      score: state.score + scoreDelta,
      maxTile: Math.max(state.maxTile, maxTile),
      status,
      moves: [...state.moves, direction],
      nextTileId: spawned.nextTileId,
    },
    moved: true,
    mergedValues,
    decayedCount,
  };
}

/**
 * Advances real-time decay timers (Hard mode only).
 * Call this from a requestAnimationFrame or interval loop.
 */
export function tickRealTimeDecay(
  state: GameState,
  deltaSeconds: number,
): TickResult {
  const config = DIFFICULTY_CONFIGS[state.difficulty];
  if (state.status !== "playing" || config.timerMode !== "seconds") {
    return { state, decayedCount: 0 };
  }

  let decayedCount = 0;
  let changed = false;

  const updatedTiles = state.tiles.map((tile) => {
    if (tile.decayRemaining === null) return tile;
    changed = true;

    const remaining = tile.decayRemaining - deltaSeconds;
    if (remaining <= 0) {
      decayedCount += 1;
      return decayTile(tile, config.minDecayValue, config.decayLimit);
    }

    return {
      ...tile,
      justDecayed: false,
      decayRemaining: remaining,
    };
  });

  if (!changed) {
    return { state, decayedCount: 0 };
  }

  return {
    state: {
      ...state,
      tiles: updatedTiles,
    },
    decayedCount,
  };
}
