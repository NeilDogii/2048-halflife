"use client";

import { Tile as TileType } from "@/engine/types";

interface TileProps {
  tile: TileType;
}

const TILE_STYLES: Record<number, string> = {
  2: "bg-[#262523] text-[#e7e5e4] border-[#3a3835]",
  4: "bg-[#33312d] text-[#f5f5f4] border-[#494640]",
  8: "bg-[#4d3c2e] text-[#fef3c7] border-[#6b523e]",
  16: "bg-[#7c4327] text-[#fff7ed] border-[#9a5533]",
  32: "bg-[#a34824] text-[#fff7ed] border-[#c25930]",
  64: "bg-[#c2410c] text-[#fff7ed] border-[#ea580c]",
  128: "bg-[#b4741c] text-[#1c1917] border-[#d9932b]",
  256: "bg-[#ca8a04] text-[#1c1917] border-[#eab308]",
  512: "bg-[#4d7c58] text-[#f0fdf4] border-[#65a373]",
  1024: "bg-[#2f6f6d] text-[#f0fdfa] border-[#429491]",
  2048: "bg-[#e7d8b1] text-[#111110] border-[#f5ecd4]",
};

function getTileStyle(value: number): string {
  return TILE_STYLES[value] ?? "bg-[#f4f1ea] text-[#111110] border-white";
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

  const ringColor = isUrgent ? "#dc2626" : isWarning ? "#f59e0b" : "#a8a29e";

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
        className={`relative flex h-full w-full items-center justify-center rounded-xl border font-bold tracking-tight tabular-nums select-none ${getTileStyle(tile.value)} ${animClass} ${isUrgent ? "animate-decay-urgent" : ""}`}
      >
        {hasDecay && (
          <svg
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <rect
              x="3"
              y="3"
              width="94"
              height="94"
              rx="13"
              ry="13"
              fill="none"
              stroke="rgba(17, 17, 16, 0.35)"
              strokeWidth="4.5"
            />
            <rect
              x="3"
              y="3"
              width="94"
              height="94"
              rx="13"
              ry="13"
              fill="none"
              stroke={ringColor}
              strokeWidth="4.5"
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
