"use client";

import { Tile as TileType } from "@/engine/types";

interface TileProps {
  tile: TileType;
}

const TILE_STYLES: Record<number, string> = {
  2: "bg-slate-800 text-slate-200 border-slate-700/80",
  4: "bg-slate-700 text-slate-100 border-slate-600/80",
  8: "bg-sky-900/90 text-sky-100 border-sky-700/70",
  16: "bg-sky-800/95 text-white border-sky-500/70",
  32: "bg-cyan-700 text-white border-cyan-400/60",
  64: "bg-teal-600 text-white border-teal-300/60",
  128: "bg-indigo-600 text-white border-indigo-400/70 shadow-[0_0_18px_rgba(99,102,241,0.35)]",
  256: "bg-violet-600 text-white border-violet-400/70 shadow-[0_0_22px_rgba(139,92,246,0.4)]",
  512: "bg-fuchsia-600 text-white border-fuchsia-400/70 shadow-[0_0_24px_rgba(217,70,239,0.45)]",
  1024: "bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_28px_rgba(245,158,11,0.5)]",
  2048: "bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-500 text-slate-950 border-yellow-200 shadow-[0_0_32px_rgba(250,204,21,0.65)]",
};

function getTileStyle(value: number): string {
  return (
    TILE_STYLES[value] ??
    "bg-gradient-to-br from-rose-500 via-fuchsia-500 to-indigo-500 text-white border-white/60 shadow-[0_0_34px_rgba(244,63,94,0.65)]"
  );
}

function getFontSize(value: number): string {
  if (value >= 1024) return "text-xl sm:text-2xl";
  if (value >= 128) return "text-2xl sm:text-3xl";
  return "text-3xl sm:text-4xl";
}

export function Tile({ tile }: TileProps) {
  const hasDecay =
    tile.decayRemaining !== null && tile.decayMax !== null && tile.decayMax > 0;
  const ratio = hasDecay
    ? Math.max(0, Math.min(1, tile.decayRemaining! / tile.decayMax!))
    : 1;

  const isUrgent = hasDecay && ratio <= 0.25;
  const isWarning = hasDecay && ratio > 0.25 && ratio <= 0.5;

  const ringColor = isUrgent
    ? "#f43f5e" // rose-500
    : isWarning
      ? "#fbbf24" // amber-400
      : "#38bdf8"; // sky-400

  const animClass = tile.justDecayed
    ? "animate-tile-decay-hit"
    : tile.isMerged
      ? "animate-tile-merge"
      : tile.isNew
        ? "animate-tile-spawn"
        : "";

  return (
    <div
      className="absolute left-0 top-0 h-1/4 w-1/4 p-1.5 transition-transform duration-150 ease-out will-change-transform sm:p-2"
      style={{
        transform: `translate3d(${tile.col * 100}%, ${tile.row * 100}%, 0)`,
      }}
    >
      <div
        className={`relative flex h-full w-full items-center justify-center rounded-xl border font-bold tracking-tight select-none ${getTileStyle(tile.value)} ${animClass} ${isUrgent ? "animate-decay-urgent" : ""}`}
      >
        {/* SVG Perimeter Decay Ring */}
        {hasDecay && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            {/* Subtle track */}
            <rect
              x="3"
              y="3"
              width="94"
              height="94"
              rx="14"
              ry="14"
              fill="none"
              stroke="rgba(15, 23, 42, 0.45)"
              strokeWidth="5"
            />
            {/* Active draining perimeter */}
            <rect
              x="3"
              y="3"
              width="94"
              height="94"
              rx="14"
              ry="14"
              fill="none"
              stroke={ringColor}
              strokeWidth="5"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={100}
              strokeDashoffset={100 - ratio * 100}
              className="transition-[stroke-dashoffset,stroke] duration-150 ease-linear"
            />
          </svg>
        )}

        <span className={`relative z-10 ${getFontSize(tile.value)}`}>
          {tile.value}
        </span>
      </div>
    </div>
  );
}
