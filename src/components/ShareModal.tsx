"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Link2,
  ShieldCheck,
  Trophy,
  User,
  X,
} from "lucide-react";
import { buildShareUrl } from "@/engine/hash";
import { DIFFICULTY_CONFIGS, GameState } from "@/engine/types";

interface ShareModalProps {
  open: boolean;
  state: GameState;
  onClose: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function ShareModal({ open, state, onClose }: ShareModalProps) {
  const [copiedType, setCopiedType] = useState<"link" | "text" | null>(null);

  const shareUrl = useMemo(() => {
    if (!open) return "";
    return buildShareUrl(state);
  }, [open, state]);

  if (!open) return null;

  const diffConfig = DIFFICULTY_CONFIGS[state.difficulty];
  const formattedTime = formatDuration(state.elapsedSeconds);

  const copyText = async (text: string, type: "link" | "text") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleCopySummary = () => {
    const summary = [
      `2048: Half-Life (${state.seedDate})`,
      `Player: ${state.playerName} | ${diffConfig.label}`,
      `Score: ${state.score.toLocaleString()} | Max Tile: ${state.maxTile} | Time: ${formattedTime}`,
      `Verify & Watch Replay: ${shareUrl}`,
    ].join("\n");
    copyText(summary, "text");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#292825] bg-[#181816] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verifiable Run
            </p>
            <h2
              id="share-modal-title"
              className="mt-1 text-2xl font-bold tracking-tight text-[#f4f1ea]"
            >
              Share Your Score
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="rounded-lg p-1.5 text-stone-400 transition hover:bg-[#262523] hover:text-[#f4f1ea]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 rounded-xl border border-[#292825] bg-[#111110] p-4">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#f4f1ea]">
              <User className="h-3.5 w-3.5 text-orange-400" />
              {state.playerName}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-stone-500" />
              {state.seedDate}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-[#242320] bg-[#181816] p-2.5">
              <p className="text-[11px] uppercase tracking-wider text-stone-500">
                Score
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-[#f4f1ea]">
                {state.score.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[#242320] bg-[#181816] p-2.5">
              <p className="text-[11px] uppercase tracking-wider text-stone-500">
                Max Tile
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-orange-400">
                {state.maxTile}
              </p>
            </div>
            <div className="rounded-lg border border-[#242320] bg-[#181816] p-2.5">
              <p className="text-[11px] uppercase tracking-wider text-stone-500">
                Time
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-lg font-bold tabular-nums text-stone-200">
                <Clock className="h-3.5 w-3.5 text-stone-500" />
                {formattedTime}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#242320] pt-3 text-xs text-stone-400">
            <span className="inline-flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              Difficulty:{" "}
              <strong className="text-[#f4f1ea]">{diffConfig.label}</strong>
            </span>
            <span className="tabular-nums">{state.moves.length} moves</span>
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="share-url-input"
            className="text-xs font-medium text-stone-400"
          >
            Replay &amp; Verification Link
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              id="share-url-input"
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-xl border border-[#292825] bg-[#111110] px-3 py-2 text-xs text-stone-300 outline-none focus:border-stone-500"
            />
            <button
              type="button"
              onClick={() => copyText(shareUrl, "link")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#f4f1ea] px-3.5 py-2 text-xs font-semibold text-[#111110] transition hover:bg-white"
            >
              {copiedType === "link" ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Link2 className="h-4 w-4" />
                  Copy Link
                </>
              )}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopySummary}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#3a3835] bg-[#201f1d] px-4 py-2.5 text-sm font-semibold text-[#f4f1ea] transition hover:bg-[#2a2926]"
        >
          {copiedType === "text" ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" />
              Copied Score Card
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy Score Card + Link
            </>
          )}
        </button>
      </div>
    </div>
  );
}
