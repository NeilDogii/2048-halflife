"use client";

import { FormEvent } from "react";
import { Calendar, Flame, Info, Play, Shield, User, Zap } from "lucide-react";
import { DIFFICULTY_CONFIGS, Difficulty } from "@/engine/types";

interface LandingScreenProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  difficulty: Difficulty;
  onDifficultyChange: (difficulty: Difficulty) => void;
  seedDate: string;
  onStart: () => void;
  onOpenInfo: () => void;
}

const DIFFICULTY_META: Record<
  Difficulty,
  { icon: typeof Shield; accent: string; ring: string }
> = {
  easy: {
    icon: Shield,
    accent: "text-emerald-400",
    ring: "border-emerald-500/70 bg-emerald-500/10",
  },
  normal: {
    icon: Flame,
    accent: "text-amber-400",
    ring: "border-amber-500/70 bg-amber-500/10",
  },
  hard: {
    icon: Zap,
    accent: "text-rose-400",
    ring: "border-rose-500/70 bg-rose-500/10",
  },
};

export function LandingScreen({
  playerName,
  onPlayerNameChange,
  difficulty,
  onDifficultyChange,
  seedDate,
  onStart,
  onOpenInfo,
}: LandingScreenProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onStart();
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-800/90 bg-slate-900/90 p-6 shadow-[0_24px_80px_rgba(2,6,23,0.85)] sm:p-8">
        {/* Top bar: Daily seed badge + Info button */}
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1 text-xs font-medium text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-sky-400" />
            Daily Seed: {seedDate}
          </span>

          <button
            type="button"
            onClick={onOpenInfo}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-sky-500/60 hover:text-white"
            aria-label="How to play"
          >
            <Info className="h-3.5 w-3.5 text-sky-400" />
            Rules
          </button>
        </div>

        {/* Title */}
        <div className="mt-6">
          <h1 className="text-4xl font-extrabold tracking-tight text-white">
            2048<span className="text-sky-400">: Half-Life</span>
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            High-value tiles decay if you stall. Same daily board for
            everyone—beat the clock and share your verified run.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-6">
          {/* Player Name */}
          <div>
            <label
              htmlFor="player-name-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Your Name
            </label>
            <div className="relative mt-2">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="player-name-input"
                type="text"
                maxLength={24}
                placeholder="Enter a name for your score card..."
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/90 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-sky-500"
              />
            </div>
          </div>

          {/* Difficulty Picker */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Difficulty
            </span>
            <div className="mt-2 grid gap-2.5">
              {Object.values(DIFFICULTY_CONFIGS).map((cfg) => {
                const isSelected = difficulty === cfg.id;
                const meta = DIFFICULTY_META[cfg.id];
                const Icon = meta.icon;

                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => onDifficultyChange(cfg.id)}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      isSelected
                        ? meta.ring
                        : "border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-950"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 shrink-0 ${meta.accent}`} />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {cfg.label}
                        </p>
                        <p className="text-xs text-slate-400">{cfg.tagline}</p>
                      </div>
                    </div>

                    <span
                      className={`h-4 w-4 rounded-full border-2 transition ${
                        isSelected
                          ? "border-sky-400 bg-sky-400"
                          : "border-slate-600"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start Button */}
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-[0_10px_30px_rgba(14,165,233,0.3)] transition hover:bg-sky-400"
          >
            <Play className="h-4 w-4 fill-current" />
            Play Daily Puzzle
          </button>
        </form>
      </div>
    </div>
  );
}
