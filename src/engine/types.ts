export type Difficulty = "easy" | "normal" | "hard";

export type Direction = "up" | "down" | "left" | "right";

export type TimerMode = "moves" | "seconds";

export type GameStatus = "playing" | "paused" | "gameover";

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  tagline: string;
  timerMode: TimerMode;
  decayLimit: number; // moves for easy/normal, seconds for hard
  minDecayValue: number; // tiles >= this value get a decay timer
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: "easy",
    label: "Easy",
    tagline: "Tiles ≥ 32 decay after 16 moves",
    timerMode: "moves",
    decayLimit: 16,
    minDecayValue: 32,
  },
  normal: {
    id: "normal",
    label: "Normal",
    tagline: "Tiles ≥ 32 decay after 10 moves",
    timerMode: "moves",
    decayLimit: 10,
    minDecayValue: 32,
  },
  hard: {
    id: "hard",
    label: "Hard",
    tagline: "Tiles ≥ 32 decay after 12 seconds (real-time)",
    timerMode: "seconds",
    decayLimit: 12,
    minDecayValue: 32,
  },
};

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  isNew?: boolean;
  isMerged?: boolean;
  justDecayed?: boolean;
  decayRemaining: number | null; // null if tile < minDecayValue
  decayMax: number | null;
}

export interface GameState {
  tiles: Tile[];
  score: number;
  maxTile: number;
  status: GameStatus;
  difficulty: Difficulty;
  seedDate: string; // YYYY-MM-DD (UTC)
  playerName: string;
  moves: Direction[];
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
  verifiedScore: number;
  verifiedMaxTile: number;
  isValid: boolean;
}
