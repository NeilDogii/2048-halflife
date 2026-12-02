"use client";

import { PointerEvent, useEffect, useRef } from "react";
import { Play, RotateCcw, Share2, Trophy } from "lucide-react";
import { Direction, GameStatus, Tile as TileType } from "@/engine/types";
import { Tile } from "./Tile";

interface BoardProps {
  tiles: TileType[];
  status: GameStatus;
  score: number;
  maxTile: number;
  shakeKey?: number;
  showMilestone?: boolean;
  isReplaying?: boolean;
  onMove: (direction: Direction) => void;
  onResume: () => void;
  onRestart: () => void;
  onShare: () => void;
  onContinueMilestone?: () => void;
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
const SWIPE_THRESHOLD = 28;

export function Board({
  tiles,
  status,
  score,
  maxTile,
  shakeKey = 0,
  showMilestone = false,
  isReplaying = false,
  onMove,
  onResume,
  onRestart,
  onShare,
  onContinueMilestone,
}: BoardProps) {
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (status !== "playing" || isReplaying || showMilestone) return;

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
  }, [status, isReplaying, showMilestone, onMove]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (status !== "playing" || isReplaying || showMilestone) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = null;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < SWIPE_THRESHOLD) return;

    if (absX > absY) {
      onMove(dx > 0 ? "right" : "left");
    } else {
      onMove(dy > 0 ? "down" : "up");
    }
  };

  const handlePointerCancel = () => {
    dragStartRef.current = null;
  };

  return (
    <div
      key={shakeKey > 0 ? `shake-${shakeKey}` : "board"}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className={`relative aspect-square w-full max-w-115 touch-none select-none rounded-2xl border border-[#292825] bg-[#181816] p-2 sm:p-2.5 ${shakeKey > 0 ? "animate-board-shake" : ""}`}
    >
      <div className="relative h-full w-full">
        <div className="grid h-full w-full grid-cols-4 grid-rows-4">
          {EMPTY_CELLS.map((cell) => (
            <div key={cell} className="p-1.5 sm:p-2">
              <div className="h-full w-full rounded-xl bg-[#201f1d] ring-1 ring-inset ring-[#2b2a27]" />
            </div>
          ))}
        </div>

        <div className="pointer-events-none absolute inset-0">
          {tiles.map((tile) => (
            <Tile key={tile.id} tile={tile} />
          ))}
        </div>
      </div>

      {status === "paused" && !isReplaying && !showMilestone && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#111110]/85 backdrop-blur-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
            Paused
          </p>
          <p className="text-sm text-stone-500">Decay timers are frozen.</p>
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center gap-2 rounded-xl bg-[#f4f1ea] px-5 py-2.5 text-sm font-semibold text-[#111110] transition hover:bg-white"
          >
            <Play className="h-4 w-4 fill-current" />
            Resume
          </button>
        </div>
      )}

      {showMilestone && !isReplaying && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 rounded-2xl bg-[#111110]/88 p-6 text-center backdrop-blur-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#3a3835] bg-[#201f1d] text-amber-400">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              Milestone Reached
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#f4f1ea]">
              2048
            </h2>
            <p className="mt-1 text-sm text-stone-400">
              Keep pushing for 4096 or lock in your score.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onContinueMilestone}
              className="inline-flex items-center gap-2 rounded-xl bg-[#f4f1ea] px-4 py-2.5 text-sm font-semibold text-[#111110] transition hover:bg-white"
            >
              <Play className="h-4 w-4 fill-current" />
              Keep Going
            </button>
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-2 rounded-xl border border-[#3a3835] bg-[#201f1d] px-4 py-2.5 text-sm font-semibold text-[#f4f1ea] transition hover:bg-[#2a2926]"
            >
              <Share2 className="h-4 w-4" />
              Share Run
            </button>
          </div>
        </div>
      )}

      {status === "gameover" && !isReplaying && !showMilestone && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 rounded-2xl bg-[#111110]/88 p-6 text-center backdrop-blur-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-400">
              No Moves Left
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#f4f1ea]">
              Game Over
            </h2>
          </div>

          <div className="flex items-center gap-6 rounded-xl border border-[#292825] bg-[#181816] px-6 py-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-500">
                Score
              </p>
              <p className="text-xl font-bold tabular-nums text-[#f4f1ea]">
                {score.toLocaleString()}
              </p>
            </div>
            <div className="h-8 w-px bg-[#292825]" />
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-500">
                Max Tile
              </p>
              <p className="text-xl font-bold tabular-nums text-orange-400">
                {maxTile}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-2 rounded-xl bg-[#f4f1ea] px-4 py-2.5 text-sm font-semibold text-[#111110] transition hover:bg-white"
            >
              <Share2 className="h-4 w-4" />
              Share Run
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-2 rounded-xl border border-[#3a3835] bg-[#201f1d] px-4 py-2.5 text-sm font-semibold text-[#f4f1ea] transition hover:bg-[#2a2926]"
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
