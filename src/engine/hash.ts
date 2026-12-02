import { applyMove, createInitialState } from "./game";
import { createSeededPRNG, dateToOffset, offsetToDate } from "./prng";
import { DecodedRun, Difficulty, Direction, GameState } from "./types";

const HASH_VERSION = 1;

const DIFFICULTY_TO_BYTE: Record<Difficulty, number> = {
  easy: 0,
  normal: 1,
  hard: 2,
};

const BYTE_TO_DIFFICULTY: Record<number, Difficulty> = {
  0: "easy",
  1: "normal",
  2: "hard",
};

const DIR_TO_BITS: Record<Direction, number> = {
  up: 0,
  down: 1,
  left: 2,
  right: 3,
};

const BITS_TO_DIR: Record<number, Direction> = {
  0: "up",
  1: "down",
  2: "left",
  3: "right",
};

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a completed (or in-progress) GameState into a compact Base64url hash.
 *
 * Binary layout:
 * [0]       Version (1B)
 * [1..2]    DateOffset from 2026-01-01 (2B, uint16 BE)
 * [3]       Difficulty (1B: 0=easy, 1=normal, 2=hard)
 * [4..5]    TotalSeconds (2B, uint16 BE, capped at 65535)
 * [6..7]    MoveCount (2B, uint16 BE, capped at 65535)
 * [8]       NameByteLength (1B, max 32 bytes)
 * [9..9+L]  UTF-8 Player Name
 * [rest]    Packed moves (4 moves per byte, 2 bits each)
 */
export function encodeRunHash(state: GameState): string {
  const encoder = new TextEncoder();
  const rawNameBytes = encoder.encode(state.playerName.trim() || "Anonymous");
  const nameBytes = rawNameBytes.slice(0, 32);

  const dateOffset = Math.min(65535, dateToOffset(state.seedDate));
  const totalSeconds = Math.min(
    65535,
    Math.max(0, Math.floor(state.elapsedSeconds)),
  );
  const moveCount = Math.min(65535, state.moves.length);
  const packedMoveBytes = Math.ceil(moveCount / 4);

  const headerSize = 9;
  const buffer = new Uint8Array(
    headerSize + nameBytes.length + packedMoveBytes,
  );
  const view = new DataView(buffer.buffer);

  view.setUint8(0, HASH_VERSION);
  view.setUint16(1, dateOffset, false);
  view.setUint8(3, DIFFICULTY_TO_BYTE[state.difficulty]);
  view.setUint16(4, totalSeconds, false);
  view.setUint16(6, moveCount, false);
  view.setUint8(8, nameBytes.length);

  buffer.set(nameBytes, headerSize);

  const movesStart = headerSize + nameBytes.length;
  for (let i = 0; i < moveCount; i++) {
    const byteIdx = movesStart + (i >> 2);
    const shift = (3 - (i & 3)) * 2;
    buffer[byteIdx] |= DIR_TO_BITS[state.moves[i]] << shift;
  }

  return toBase64Url(buffer);
}

/**
 * Decodes a Base64url run hash and deterministically replays all moves
 * against the daily seed to verify the score and max tile.
 */
export function decodeAndVerifyRun(hash: string): DecodedRun | null {
  try {
    const bytes = fromBase64Url(hash.trim());
    if (bytes.length < 9) return null;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const version = view.getUint8(0);
    if (version !== HASH_VERSION) return null;

    const dateOffset = view.getUint16(1, false);
    const diffByte = view.getUint8(3);
    const difficulty = BYTE_TO_DIFFICULTY[diffByte];
    if (!difficulty) return null;

    const totalSeconds = view.getUint16(4, false);
    const moveCount = view.getUint16(6, false);
    const nameLen = view.getUint8(8);

    const movesStart = 9 + nameLen;
    const expectedMoveBytes = Math.ceil(moveCount / 4);
    if (bytes.length < movesStart + expectedMoveBytes) return null;

    const decoder = new TextDecoder();
    const playerName =
      decoder.decode(bytes.slice(9, movesStart)) || "Anonymous";
    const seedDate = offsetToDate(dateOffset);

    const moves: Direction[] = [];
    for (let i = 0; i < moveCount; i++) {
      const byteIdx = movesStart + (i >> 2);
      const shift = (3 - (i & 3)) * 2;
      const bits = (bytes[byteIdx] >> shift) & 0b11;
      moves.push(BITS_TO_DIR[bits]);
    }

    // Deterministically replay the run to verify score and max tile
    const prng = createSeededPRNG(seedDate, difficulty);
    let simState = createInitialState(difficulty, playerName, seedDate, prng);

    for (const dir of moves) {
      const res = applyMove(simState, dir, prng);
      simState = res.state;
    }

    return {
      version,
      seedDate,
      difficulty,
      totalSeconds,
      playerName,
      moves,
      verifiedScore: simState.score,
      verifiedMaxTile: simState.maxTile,
      isValid: true,
    };
  } catch {
    return null;
  }
}

/**
 * Helper to build a full shareable URL for the current run.
 */
export function buildShareUrl(state: GameState): string {
  const hash = encodeRunHash(state);
  if (typeof window === "undefined") return `?run=${hash}`;
  const url = new URL(window.location.href);
  url.search = "";
  url.searchParams.set("run", hash);
  return url.toString();
}
