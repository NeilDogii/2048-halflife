"use client";

import { useEffect } from "react";
import { Play, RotateCcw, Share2 } from "lucide-react";
import { Direction, GameStatus, Tile as TileType } from "@/engine/types";
import { Tile } from "./Tile";

interface BoardProps {
  tiles: TileType[];
  status: GameStatus;
  score: number;
  maxTile: number;
  isReplaying?: boolean;
  onMove: (direction: Direction) => void;
  onResume: () => void;
  onRestart: () => void;
  onShare: () => void;
}

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};

const EMPTY_CELLS = Array.from({ length: 16 }, (_, i) => i);

export function Board({
  tiles,
  status,
  score,
  maxTile,
  isReplaying = false,
  onMove,
  onResume,
  onRestart,
  onShare,
}: BoardProps) {
  useEffect(() => {
    if (status !== "playing" || isReplaying) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const direction = KEY_TO_DIRECTION[e.code];
      if (!direction) return;

      e.preventDefault();
      onMove(direction);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [status, isReplaying, onMove]);

  return (
    <div className="relative aspect-square w-full max-w-115 rounded-2xl border border-slate-800/90 bg-slate-900/90 p-2 shadow-[0_20px_60px_rgba(2,6,23,0.75)] sm:p-2.5">
      {/* Inner coordinate space shared by background cells and absolute tiles */}
      <div className="relative h-full w-full">
        {/* Background 4x4 grid */}
        <div className="grid h-full w-full grid-cols-4 grid-rows-4">
          {EMPTY_CELLS.map((cell) => (
            <div key={cell} className="p-1.5 sm:p-2">
              <div className="h-full w-full rounded-xl bg-slate-800/45 ring-1 ring-inset ring-slate-700/35" />
            </div>
          ))}
        </div>

        {/* Active tiles layer */}
        <div className="pointer-events-none absolute inset-0">
          {tiles.map((tile) => (
            <Tile key={tile.id} tile={tile} />
          ))}
        </div>
      </div>

      {/* Pause Overlay */}
      {status === "paused" && !isReplaying && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-2xl bg-slate-950/80 backdrop-blur-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sky-400">
            Paused
          </p>
          <p className="text-sm text-slate-400">All decay timers are frozen.</p>
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            <Play className="h-4 w-4 fill-current" />
            Resume
          </button>
        </div>
      )}

      {/* Game Over Overlay */}
      {status === "gameover" && !isReplaying && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 rounded-2xl bg-slate-950/85 p-6 text-center backdrop-blur-md">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-rose-400">
              No Moves Left
            </p>
            <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-white">
              Game Over
            </h2>
          </div>

          <div className="flex items-center gap-6 rounded-xl border border-slate-800 bg-slate-900/90 px-6 py-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Score
              </p>
              <p className="text-xl font-bold text-white">
                {score.toLocaleString()}
              </p>
            </div>
            <div className="h-8 w-px bg-slate-800" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Max Tile
              </p>
              <p className="text-xl font-bold text-sky-400">{maxTile}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              <Share2 className="h-4 w-4" />
              Share Run
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Try Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
