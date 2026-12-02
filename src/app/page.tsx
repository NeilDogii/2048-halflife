"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Info,
  Pause,
  Play,
  RotateCcw,
  Share2,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { synth } from "@/audio/synth";
import { Board } from "@/components/Board";
import { CustomCursor } from "@/components/CustomCursor";
import { InfoModal } from "@/components/InfoModal";
import { LandingScreen } from "@/components/LandingScreen";
import { ShareModal } from "@/components/ShareModal";
import {
  applyMove,
  createInitialState,
  tickRealTimeDecay,
} from "@/engine/game";
import { decodeAndVerifyRun } from "@/engine/hash";
import { createSeededPRNG, getTodayUTC } from "@/engine/prng";
import {
  DIFFICULTY_CONFIGS,
  DecodedRun,
  Difficulty,
  Direction,
  GameState,
} from "@/engine/types";

type ViewMode = "landing" | "game" | "replay";

const STORAGE_NAME_KEY = "2048_halflife_player_name";

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function HomePage() {
  const [view, setView] = useState<ViewMode>("landing");
  const [seedDate] = useState<string>(() => getTodayUTC());
  const [playerName, setPlayerName] = useState<string>("");
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [muted, setMuted] = useState<boolean>(false);
  const [infoOpen, setInfoOpen] = useState<boolean>(false);
  const [shareOpen, setShareOpen] = useState<boolean>(false);

  // Active game state + refs to keep audio/timers clean in React Strict Mode
  const [gameState, setGameState] = useState<GameState | null>(null);
  const gameStateRef = useRef<GameState | null>(null);
  const prngRef = useRef<(() => number) | null>(null);

  // Replay state (when opening a ?run= link)
  const [decodedRun, setDecodedRun] = useState<DecodedRun | null>(null);
  const [replayState, setReplayState] = useState<GameState | null>(null);
  const [replayStep, setReplayStep] = useState<number>(0);
  const [replayPlaying, setReplayPlaying] = useState<boolean>(false);
  const replayPrngRef = useRef<(() => number) | null>(null);
  const replayStateRef = useRef<GameState | null>(null);

  // Load saved player name and check for ?run= share hash on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_NAME_KEY);
      if (saved) setPlayerName(saved);
    } catch {
      // Ignore storage errors
    }

    const params = new URLSearchParams(window.location.search);
    const runHash = params.get("run");
    if (runHash) {
      const verified = decodeAndVerifyRun(runHash);
      if (verified) {
        const prng = createSeededPRNG(verified.seedDate, verified.difficulty);
        const initial = createInitialState(
          verified.difficulty,
          verified.playerName,
          verified.seedDate,
          prng,
        );
        replayPrngRef.current = prng;
        replayStateRef.current = initial;
        setDecodedRun(verified);
        setReplayState(initial);
        setReplayStep(0);
        setReplayPlaying(true);
        setView("replay");
      }
    }
  }, []);

  const handlePlayerNameChange = (name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem(STORAGE_NAME_KEY, name);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    synth.setMuted(next);
  };

  const startGame = useCallback(
    (selectedDifficulty: Difficulty = difficulty) => {
      const cleanName = playerName.trim() || "Anonymous";
      const prng = createSeededPRNG(seedDate, selectedDifficulty);
      const initial = createInitialState(
        selectedDifficulty,
        cleanName,
        seedDate,
        prng,
      );

      prngRef.current = prng;
      gameStateRef.current = initial;
      setGameState(initial);
      setShareOpen(false);
      setView("game");
    },
    [difficulty, playerName, seedDate],
  );

  const handleMove = useCallback((direction: Direction) => {
    const current = gameStateRef.current;
    const prng = prngRef.current;
    if (!current || !prng || current.status !== "playing") return;

    const result = applyMove(current, direction, prng);
    if (!result.moved) return;

    gameStateRef.current = result.state;
    setGameState(result.state);

    if (result.mergedValues.length > 0) {
      synth.playMerge(result.mergedValues);
    } else {
      synth.playSlide();
    }

    if (result.decayedCount > 0) {
      synth.playDecay();
    }

    if (result.state.status === "gameover") {
      synth.playGameOver();
    }
  }, []);

  const togglePause = () => {
    const current = gameStateRef.current;
    if (!current || current.status === "gameover") return;
    const nextStatus = current.status === "paused" ? "playing" : "paused";
    const updated: GameState = { ...current, status: nextStatus };
    gameStateRef.current = updated;
    setGameState(updated);
  };

  // Elapsed seconds counter (runs while actively playing)
  useEffect(() => {
    if (view !== "game" || gameState?.status !== "playing") return;

    const timer = window.setInterval(() => {
      const current = gameStateRef.current;
      if (!current || current.status !== "playing") return;
      const updated: GameState = {
        ...current,
        elapsedSeconds: current.elapsedSeconds + 1,
      };
      gameStateRef.current = updated;
      setGameState(updated);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [view, gameState?.status]);

  // Real-time decay loop (Hard mode only)
  useEffect(() => {
    if (
      view !== "game" ||
      gameState?.status !== "playing" ||
      gameState.difficulty !== "hard"
    ) {
      return;
    }

    let lastTime = performance.now();
    const interval = window.setInterval(() => {
      const current = gameStateRef.current;
      if (!current || current.status !== "playing") return;

      const now = performance.now();
      const deltaSeconds = (now - lastTime) / 1000;
      lastTime = now;

      const result = tickRealTimeDecay(current, deltaSeconds);
      if (result.state !== current) {
        gameStateRef.current = result.state;
        setGameState(result.state);
        if (result.decayedCount > 0) {
          synth.playDecay();
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [view, gameState?.status, gameState?.difficulty]);

  // Replay playback loop
  useEffect(() => {
    if (view !== "replay" || !replayPlaying || !decodedRun) return;

    if (replayStep >= decodedRun.moves.length) {
      setReplayPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const current = replayStateRef.current;
      const prng = replayPrngRef.current;
      if (!current || !prng) return;

      const dir = decodedRun.moves[replayStep];
      const res = applyMove(current, dir, prng);
      replayStateRef.current = res.state;
      setReplayState(res.state);
      setReplayStep((s) => s + 1);
    }, 110);

    return () => window.clearTimeout(timer);
  }, [view, replayPlaying, replayStep, decodedRun]);

  const restartReplay = () => {
    if (!decodedRun) return;
    const prng = createSeededPRNG(decodedRun.seedDate, decodedRun.difficulty);
    const initial = createInitialState(
      decodedRun.difficulty,
      decodedRun.playerName,
      decodedRun.seedDate,
      prng,
    );
    replayPrngRef.current = prng;
    replayStateRef.current = initial;
    setReplayState(initial);
    setReplayStep(0);
    setReplayPlaying(true);
  };

  const exitReplayToLanding = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("run");
    window.history.replaceState({}, "", url.toString());
    setReplayPlaying(false);
    setDecodedRun(null);
    setView("landing");
  };

  return (
    <main className="relative min-h-screen w-full bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.12),_transparent_55%)]">
      <CustomCursor />

      {/* LANDING VIEW */}
      {view === "landing" && (
        <LandingScreen
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          seedDate={seedDate}
          onStart={() => startGame(difficulty)}
          onOpenInfo={() => setInfoOpen(true)}
        />
      )}

      {/* ACTIVE GAME VIEW */}
      {view === "game" && gameState && (
        <div className="mx-auto flex min-h-screen w-full max-w-[500px] flex-col items-center justify-center px-4 py-6">
          {/* Top Navigation Bar */}
          <div className="mb-4 flex w-full items-center justify-between">
            <button
              type="button"
              onClick={() => setView("landing")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Menu
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute audio" : "Mute audio"}
                className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-sky-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                aria-label="How to play"
                className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                <Info className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={togglePause}
                disabled={gameState.status === "gameover"}
                aria-label={
                  gameState.status === "paused" ? "Resume game" : "Pause game"
                }
                className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-slate-300 transition hover:border-slate-700 hover:text-white disabled:opacity-40"
              >
                {gameState.status === "paused" ? (
                  <Play className="h-4 w-4 fill-current text-sky-400" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => startGame(gameState.difficulty)}
                aria-label="Restart daily puzzle"
                className="rounded-xl border border-slate-800 bg-slate-900/90 p-2 text-slate-300 transition hover:border-slate-700 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* HUD: Score, Max Tile, Time */}
          <div className="mb-4 grid w-full grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Score
              </p>
              <p className="mt-0.5 text-xl font-bold text-white">
                {gameState.score.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Max Tile
              </p>
              <p className="mt-0.5 text-xl font-bold text-sky-400">
                {gameState.maxTile}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-slate-900/80 px-3.5 py-2.5">
              <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Clock className="h-3 w-3" />
                Time
              </p>
              <p className="mt-0.5 text-xl font-bold text-slate-100">
                {formatTime(gameState.elapsedSeconds)}
              </p>
            </div>
          </div>

          {/* Board */}
          <Board
            tiles={gameState.tiles}
            status={gameState.status}
            score={gameState.score}
            maxTile={gameState.maxTile}
            onMove={handleMove}
            onResume={togglePause}
            onRestart={() => startGame(gameState.difficulty)}
            onShare={() => setShareOpen(true)}
          />

          {/* Footer Meta Bar */}
          <div className="mt-4 flex w-full items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-200">
                {gameState.playerName}
              </span>
              <span>•</span>
              <span className="capitalize text-sky-400">
                {DIFFICULTY_CONFIGS[gameState.difficulty].label}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {gameState.seedDate}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 font-semibold text-slate-200 transition hover:border-sky-500/60 hover:text-white"
            >
              <Share2 className="h-3.5 w-3.5 text-sky-400" />
              Share
            </button>
          </div>
        </div>
      )}

      {/* VERIFIED REPLAY VIEW */}
      {view === "replay" && decodedRun && replayState && (
        <div className="mx-auto flex min-h-screen w-full max-w-[500px] flex-col items-center justify-center px-4 py-6">
          <div className="mb-4 flex w-full items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                Verified Daily Run
              </p>
              <p className="mt-0.5 text-sm font-bold text-white">
                {decodedRun.playerName}{" "}
                <span className="font-normal text-slate-400">
                  • {DIFFICULTY_CONFIGS[decodedRun.difficulty].label} •{" "}
                  {decodedRun.seedDate}
                </span>
              </p>
            </div>

            <div className="text-right">
              <p className="text-lg font-extrabold text-white">
                {decodedRun.verifiedScore.toLocaleString()}
              </p>
              <p className="text-xs text-slate-400">
                {formatTime(decodedRun.totalSeconds)}
              </p>
            </div>
          </div>

          <Board
            tiles={replayState.tiles}
            status={replayState.status}
            score={replayState.score}
            maxTile={replayState.maxTile}
            isReplaying
            onMove={() => {}}
            onResume={() => {}}
            onRestart={() => {}}
            onShare={() => {}}
          />

          <div className="mt-4 flex w-full items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReplayPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                {replayPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={restartReplay}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>

              <span className="text-xs text-slate-400">
                {replayStep}/{decodedRun.moves.length}
              </span>
            </div>

            <button
              type="button"
              onClick={exitReplayToLanding}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
            >
              Play Today&apos;s Puzzle
            </button>
          </div>
        </div>
      )}

      {/* MODALS */}
      <InfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />
      {gameState && (
        <ShareModal
          open={shareOpen}
          state={gameState}
          onClose={() => setShareOpen(false)}
        />
      )}
    </main>
  );
}
