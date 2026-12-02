"use client";

import { Calendar, Clock, Flame, Keyboard, Share2, X } from "lucide-react";
import { DIFFICULTY_CONFIGS } from "@/engine/types";

interface InfoModalProps {
  open: boolean;
  onClose: () => void;
}

export function InfoModal({ open, onClose }: InfoModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
              How to Play
            </p>
            <h2
              id="info-modal-title"
              className="mt-1 text-2xl font-bold tracking-tight text-white"
            >
              2048: Half-Life
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Rules body */}
        <div className="mt-5 space-y-4 text-sm text-slate-300">
          <div className="flex gap-3">
            <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
            <div>
              <p className="font-semibold text-white">Slide &amp; Merge</p>
              <p className="mt-0.5 text-slate-400">
                Use{" "}
                <span className="font-medium text-slate-200">Arrow keys</span>{" "}
                or <span className="font-medium text-slate-200">WASD</span> to
                slide tiles on the 4×4 grid. Matching tiles merge and reset
                their decay timer.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold text-white">Tile Decay (Half-Life)</p>
              <p className="mt-0.5 text-slate-400">
                Any tile of{" "}
                <span className="font-medium text-slate-200">32 or higher</span>{" "}
                develops a glowing border ring. If the ring drains before you
                merge it, the tile decays down one tier (e.g. 64 → 32).
              </p>
              {/* Visual colour legend */}
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  Safe
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  Warning (&le;50%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  Critical (&le;25%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div className="w-full">
              <p className="font-semibold text-white">Difficulty Modes</p>
              <div className="mt-2 grid gap-2">
                {Object.values(DIFFICULTY_CONFIGS).map((cfg) => (
                  <div
                    key={cfg.id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-slate-100">
                      {cfg.label}
                    </span>
                    <span className="text-slate-400">{cfg.tagline}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-white">Daily Seeded Puzzles</p>
              <p className="mt-0.5 text-slate-400">
                Every UTC day generates the exact same tile spawns for everyone
                playing the same difficulty.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Share2 className="mt-0.5 h-5 w-5 shrink-0 text-violet-400" />
            <div>
              <p className="font-semibold text-white">Verifiable Share Links</p>
              <p className="mt-0.5 text-slate-400">
                Sharing your run packs your name, difficulty, time, and move
                history into a compact link so friends can verify your score and
                watch a replay.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
