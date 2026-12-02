# 2048: Half-Life

A variant of 2048 where high-value tiles decay if you stall. Built with Next.js, TypeScript, Tailwind CSS, and Bun, featuring deterministic daily boards, Web Audio synthesis, and compact verifiable replay links.

## Mechanics

- **Scaling Half-Life:** Any tile of `32` or higher develops a draining perimeter ring. Higher tiers receive more time to keep late-game builds fair. If the ring empties before the tile merges, it decays down one tier (`64 → 32`).
- **Three Difficulty Modes:**
  - **Easy:** 14 moves at `32` (+3 moves per higher tier)
  - **Normal:** 9 moves at `32` (+2 moves per higher tier)
  - **Hard:** 10 seconds real-time at `32` (+3s per higher tier)
- **Daily Seeded Boards:** Every UTC date seeds a deterministic Mulberry32 PRNG per difficulty, so everyone playing on the same day gets the exact same tile spawns.
- **Verifiable Share Links (`?run=`):** Completed or in-progress runs pack the UTC date offset, difficulty, player name, elapsed time, and 2-bit move stream (plus 1-byte move delta-times in Hard mode) into a Base64URL hash. Opening a link replays and verifies the score client-side with adjustable playback speed (`0.5x`, `1x`, `2x`, `4x`).
- **Controls & Audio:** Supports Arrow keys, WASD, click-and-drag, and touch swipes, paired with zero-asset Web Audio API synth feedback.

## Tech Stack

- **Runtime & Package Manager:** Bun
- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Audio:** Native Web Audio API

## Getting Started

```bash
bun install
bun dev
```
