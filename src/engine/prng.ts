import { Difficulty } from "./types";

// Fixed epoch for compact 2-byte date offsets in share hashes
const EPOCH_UTC_MS = Date.UTC(2026, 0, 1);
const MS_PER_DAY = 86_400_000;

/**
 * Returns today's date in YYYY-MM-DD format (UTC) so every player worldwide
 * gets the exact same daily puzzle.
 */
export function getTodayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Converts a YYYY-MM-DD string to a non-negative day offset from 2026-01-01.
 */
export function dateToOffset(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utcMs = Date.UTC(y, m - 1, d);
  return Math.max(0, Math.floor((utcMs - EPOCH_UTC_MS) / MS_PER_DAY));
}

/**
 * Converts a day offset back to a YYYY-MM-DD string (UTC).
 */
export function offsetToDate(offset: number): string {
  const date = new Date(EPOCH_UTC_MS + offset * MS_PER_DAY);
  return date.toISOString().slice(0, 10);
}

/**
 * FNV-1a 32-bit string hash to turn a seed string into an unsigned 32-bit integer.
 */
function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic Mulberry32 PRNG.
 * Returns a function that yields floats in [0, 1).
 */
export function createSeededPRNG(
  seedDate: string,
  difficulty: Difficulty,
): () => number {
  let state = hashString(`${seedDate}:${difficulty}`);

  return function next(): number {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
