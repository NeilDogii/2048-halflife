export type Difficulty = "easy" | "normal" | "hard";

export type Direction = "up" | "down" | "left" | "right";

export type TimerMode = "moves" | "seconds";

export type GameStatus = "playing" | "paused" | "gameover";

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  tagline: string;
  timerMode: TimerMode;
  baseDecayLimit: number; // limit for tile 32
  decayStepPerTier: number; // extra moves/seconds added per tier above 32
  minDecayValue: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: "easy",
    label: "Easy",
    tagline: "14 moves at 32 (+3 per higher tier)",
    timerMode: "moves",
    baseDecayLimit: 14,
    decayStepPerTier: 3,
    minDecayValue: 32,
  },
  normal: {
    id: "normal",
    label: "Normal",
    tagline: "9 moves at 32 (+2 per higher tier)",
    timerMode: "moves",
    baseDecayLimit: 9,
    decayStepPerTier: 2,
    minDecayValue: 32,
  },
  hard: {
    id: "hard",
    label: "Hard",
    tagline: "10s real-time at 32 (+3s per higher tier)",
    timerMode: "seconds",
    baseDecayLimit: 10,
    decayStepPerTier: 3,
    minDecayValue: 32,
  },
};

/**
 * Returns the decay limit (moves or seconds) for a given tile value and difficulty.
 * Returns null if the tile is below the decay threshold.
 */
export function getDecayLimit(
  difficulty: Difficulty,
  value: number,
): number | null {
  const cfg = DIFFICULTY_CONFIGS[difficulty];
  if (value < cfg.minDecayValue) return null;
  const tierAboveMin = Math.max(
    0,
    Math.round(Math.log2(value)) - Math.round(Math.log2(cfg.minDecayValue)),
  );
  return cfg.baseDecayLimit + tierAboveMin * cfg.decayStepPerTier;
}

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  isNew?: boolean;
  isMerged?: boolean;
  justDecayed?: boolean;
  decayRemaining: number | null;
  decayMax: number | null;
}

export interface GameState {
  tiles: Tile[];
  score: number;
  maxTile: number;
  hasReached2048: boolean;
  status: GameStatus;
  difficulty: Difficulty;
  seedDate: string; // YYYY-MM-DD (UTC)
  playerName: string;
  moves: Direction[];
  moveDeltas: number[]; // tenths of a second since previous move (used in Hard mode)
  elapsedSeconds: number;
  nextTileId: number;
}

export interface DecodedRun {
  version: number;
  seedDate: string;
  difficulty: Difficulty;
  totalSeconds: number;
  playerName: string;
  moves: Direction[];
  moveDeltas: number[];
  verifiedScore: number;
  verifiedMaxTile: number;
  isValid: boolean;
}
