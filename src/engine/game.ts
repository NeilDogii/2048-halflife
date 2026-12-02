import {
  DIFFICULTY_CONFIGS,
  Difficulty,
  Direction,
  GameState,
  Tile,
  getDecayLimit,
} from "./types";

export const GRID_SIZE = 4;

export interface MoveResult {
  state: GameState;
  moved: boolean;
  scoreDelta: number;
  mergedValues: number[];
  decayedCount: number;
}

export interface TickResult {
  state: GameState;
  decayedCount: number;
}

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
    hasReached2048: false,
    status: "playing",
    difficulty,
    seedDate,
    playerName,
    moves: [],
    moveDeltas: [],
    elapsedSeconds: 0,
    nextTileId,
  };
}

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

function decayTile(tile: Tile, difficulty: Difficulty): Tile {
  const nextValue = Math.max(2, Math.floor(tile.value / 2));
  const nextLimit = getDecayLimit(difficulty, nextValue);

  return {
    ...tile,
    value: nextValue,
    justDecayed: true,
    decayRemaining: nextLimit,
    decayMax: nextLimit,
  };
}

export function applyMove(
  state: GameState,
  direction: Direction,
  prng: () => number,
  deltaTenths = 0,
): MoveResult {
  if (state.status !== "playing") {
    return {
      state,
      moved: false,
      scoreDelta: 0,
      mergedValues: [],
      decayedCount: 0,
    };
  }

  const config = DIFFICULTY_CONFIGS[state.difficulty];
  const isVertical = direction === "up" || direction === "down";
  const isReverse = direction === "right" || direction === "down";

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
        const mergedValue = current.value * 2;
        const newRow = isVertical ? targetPos : lineIdx;
        const newCol = isVertical ? lineIdx : targetPos;
        const limit = getDecayLimit(state.difficulty, mergedValue);

        nextTiles.push({
          ...current,
          value: mergedValue,
          row: newRow,
          col: newCol,
          isMerged: true,
          decayRemaining: limit,
          decayMax: limit,
        });

        scoreDelta += mergedValue;
        mergedValues.push(mergedValue);
        moved = true;
        i += 2;
      } else {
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
    return {
      state,
      moved: false,
      scoreDelta: 0,
      mergedValues: [],
      decayedCount: 0,
    };
  }

  let decayedCount = 0;
  const afterDecayTiles =
    config.timerMode === "moves"
      ? nextTiles.map((tile) => {
          if (tile.isMerged || tile.decayRemaining === null) return tile;
          const remaining = tile.decayRemaining - 1;
          if (remaining <= 0) {
            decayedCount += 1;
            return decayTile(tile, state.difficulty);
          }
          return { ...tile, decayRemaining: remaining };
        })
      : nextTiles;

  const spawned = spawnTile(afterDecayTiles, state.nextTileId, prng);
  const currentMax = spawned.tiles.reduce(
    (max, t) => Math.max(max, t.value),
    0,
  );
  const nextMaxTile = Math.max(state.maxTile, currentMax);
  const status = canMove(spawned.tiles) ? "playing" : "gameover";
  const clampedDelta = Math.min(255, Math.max(0, Math.round(deltaTenths)));

  return {
    state: {
      ...state,
      tiles: spawned.tiles,
      score: state.score + scoreDelta,
      maxTile: nextMaxTile,
      hasReached2048: state.hasReached2048 || nextMaxTile >= 2048,
      status,
      moves: [...state.moves, direction],
      moveDeltas: [...state.moveDeltas, clampedDelta],
      nextTileId: spawned.nextTileId,
    },
    moved: true,
    scoreDelta,
    mergedValues,
    decayedCount,
  };
}

export function tickRealTimeDecay(
  state: GameState,
  deltaSeconds: number,
): TickResult {
  const config = DIFFICULTY_CONFIGS[state.difficulty];
  if (
    state.status !== "playing" ||
    config.timerMode !== "seconds" ||
    deltaSeconds <= 0
  ) {
    return { state, decayedCount: 0 };
  }

  let decayedCount = 0;
  let changed = false;

  const updatedTiles = state.tiles.map((tile) => {
    if (tile.decayRemaining === null) return tile;
    changed = true;

    let remaining = tile.decayRemaining - deltaSeconds;
    let currentTile = tile;

    while (remaining <= 0 && currentTile.decayRemaining !== null) {
      decayedCount += 1;
      currentTile = decayTile(currentTile, state.difficulty);
      if (currentTile.decayRemaining === null) {
        return currentTile;
      }
      remaining = currentTile.decayRemaining + remaining;
    }

    return {
      ...currentTile,
      justDecayed: currentTile !== tile,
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
