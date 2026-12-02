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
  { icon: typeof Shield; accent: string; activeBorder: string }
> = {
  easy: {
    icon: Shield,
    accent: "text-emerald-400",
    activeBorder: "border-emerald-500/60 bg-[#201f1d]",
  },
  normal: {
    icon: Flame,
    accent: "text-amber-400",
    activeBorder: "border-amber-500/60 bg-[#201f1d]",
  },
  hard: {
    icon: Zap,
    accent: "text-red-400",
    activeBorder: "border-red-500/60 bg-[#201f1d]",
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
      <div className="w-full max-w-md rounded-2xl border border-[#292825] bg-[#181816] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#292825] bg-[#111110] px-2.5 py-1 text-xs font-medium tabular-nums text-stone-400">
            <Calendar className="h-3.5 w-3.5 text-stone-500" />
            {seedDate || "Loading..."}
          </span>

          <button
            type="button"
            onClick={onOpenInfo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#292825] bg-[#111110] px-2.5 py-1 text-xs font-medium text-stone-300 transition hover:border-stone-600 hover:text-[#f4f1ea]"
            aria-label="How to play"
          >
            <Info className="h-3.5 w-3.5 text-orange-400" />
            Rules
          </button>
        </div>

        <div className="mt-6">
          <h1 className="text-4xl font-bold tracking-tight text-[#f4f1ea]">
            2048 <span className="font-normal text-stone-500">/</span>{" "}
            <span className="text-orange-500">Half-Life</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-400">
            High-value tiles decay if you stall. Same daily board for
            everyone—build fast and share your verified run.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-6">
          <div>
            <label
              htmlFor="player-name-input"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-400"
            >
              Player Name
            </label>
            <div className="relative mt-2">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                id="player-name-input"
                type="text"
                maxLength={24}
                placeholder="Name for your score card..."
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                className="w-full rounded-xl border border-[#292825] bg-[#111110] py-3 pl-10 pr-4 text-sm text-[#f4f1ea] placeholder-stone-600 outline-none transition focus:border-stone-500"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-stone-400">
              Difficulty
            </span>
            <div className="mt-2 grid gap-2">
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
                        ? meta.activeBorder
                        : "border-[#292825] bg-[#111110] hover:border-[#3a3835]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-4 w-4 shrink-0 ${meta.accent}`} />
                      <div>
                        <p className="text-sm font-semibold text-[#f4f1ea]">
                          {cfg.label}
                        </p>
                        <p className="text-xs text-stone-400">{cfg.tagline}</p>
                      </div>
                    </div>

                    <span
                      className={`h-3.5 w-3.5 rounded-full border-2 transition ${
                        isSelected
                          ? "border-orange-500 bg-orange-500"
                          : "border-stone-700"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!seedDate}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f4f1ea] px-5 py-3.5 text-sm font-bold text-[#111110] transition hover:bg-white disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            Play Daily Puzzle
          </button>
        </form>
      </div>
    </div>
  );
}
