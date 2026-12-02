"use client";

import { Calendar, Clock, Flame, Hand, Share2, X } from "lucide-react";
import { DIFFICULTY_CONFIGS } from "@/engine/types";

interface InfoModalProps {
  open: boolean;
  onClose: () => void;
}

export function InfoModal({ open, onClose }: InfoModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-[#292825] bg-[#181816] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">
              Rules
            </p>
            <h2
              id="info-modal-title"
              className="mt-1 text-2xl font-bold tracking-tight text-[#f4f1ea]"
            >
              2048: Half-Life
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="rounded-lg p-1.5 text-stone-400 transition hover:bg-[#262523] hover:text-[#f4f1ea]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-stone-300">
          <div className="flex gap-3">
            <Hand className="mt-0.5 h-5 w-5 shrink-0 text-stone-400" />
            <div>
              <p className="font-semibold text-[#f4f1ea]">Slide &amp; Merge</p>
              <p className="mt-0.5 text-stone-400">
                Use{" "}
                <span className="font-medium text-stone-200">Arrow keys</span>,{" "}
                <span className="font-medium text-stone-200">WASD</span>, or{" "}
                <span className="font-medium text-stone-200">
                  click &amp; drag
                </span>{" "}
                on the board. Matching tiles merge and reset their decay timer.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-orange-400" />
            <div>
              <p className="font-semibold text-[#f4f1ea]">Scaling Half-Life</p>
              <p className="mt-0.5 text-stone-400">
                Tiles of{" "}
                <span className="font-medium text-stone-200">32 or higher</span>{" "}
                get a draining border ring. Higher tiles get more time. If the
                ring empties before a merge, the tile decays down one tier (e.g.
                64 → 32).
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-stone-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-stone-400" />
                  Safe
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  Warning (&le;50%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                  Critical (&le;25%)
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="w-full">
              <p className="font-semibold text-[#f4f1ea]">Difficulty Modes</p>
              <div className="mt-2 grid gap-2">
                {Object.values(DIFFICULTY_CONFIGS).map((cfg) => (
                  <div
                    key={cfg.id}
                    className="flex items-center justify-between rounded-lg border border-[#292825] bg-[#111110] px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#f4f1ea]">
                      {cfg.label}
                    </span>
                    <span className="text-stone-400">{cfg.tagline}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-stone-400" />
            <div>
              <p className="font-semibold text-[#f4f1ea]">Daily Seeded Board</p>
              <p className="mt-0.5 text-stone-400">
                Every UTC day generates the exact same tile spawns for everyone
                playing the same difficulty.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Share2 className="mt-0.5 h-5 w-5 shrink-0 text-stone-400" />
            <div>
              <p className="font-semibold text-[#f4f1ea]">
                Verifiable Share Links
              </p>
              <p className="mt-0.5 text-stone-400">
                Your name, difficulty, time, and move history pack into a
                compact link so friends can verify your score and watch a
                replay.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#f4f1ea] px-5 py-2 text-sm font-semibold text-[#111110] transition hover:bg-white"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
