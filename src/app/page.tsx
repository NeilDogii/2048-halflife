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
type ReplaySpeed = 0.5 | 1 | 2 | 4;

interface ScorePopup {
  id: number;
  value: number;
}

const STORAGE_NAME_KEY = "2048_halflife_player_name";
const STORAGE_BEST_PREFIX = "2048_halflife_best_";
const REPLAY_SPEEDS: ReplaySpeed[] = [0.5, 1, 2, 4];
const REPLAY_DELAY_MS: Record<ReplaySpeed, number> = {
  0.5: 750,
  1: 420,
  2: 200,
  4: 95,
};

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function readStoredBest(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function writeStoredBest(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    return;
  }
}

export default function HomePage() {
  const [view, setView] = useState<ViewMode>("landing");
  const [seedDate, setSeedDate] = useState<string>("");
  const [playerName, setPlayerName] = useState<string>("");
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [muted, setMuted] = useState<boolean>(false);
  const [infoOpen, setInfoOpen] = useState<boolean>(false);
  const [shareOpen, setShareOpen] = useState<boolean>(false);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [shakeKey, setShakeKey] = useState<number>(0);
  const [scorePopups, setScorePopups] = useState<ScorePopup[]>([]);
  const [showMilestone, setShowMilestone] = useState<boolean>(false);
  const [milestoneDismissed, setMilestoneDismissed] = useState<boolean>(false);
  const [dailyBest, setDailyBest] = useState<number>(0);
  const [allTimeBest, setAllTimeBest] = useState<number>(0);

  const gameStateRef = useRef<GameState | null>(null);
  const prngRef = useRef<(() => number) | null>(null);
  const lastMoveTimeRef = useRef<number>(0);
  const pauseStartRef = useRef<number | null>(null);
  const popupIdRef = useRef<number>(1);

  const [decodedRun, setDecodedRun] = useState<DecodedRun | null>(null);
  const [replayState, setReplayState] = useState<GameState | null>(null);
  const [replayStep, setReplayStep] = useState<number>(0);
  const [replayPlaying, setReplayPlaying] = useState<boolean>(false);
  const [replaySpeed, setReplaySpeed] = useState<ReplaySpeed>(1);
  const replayPrngRef = useRef<(() => number) | null>(null);
  const replayStateRef = useRef<GameState | null>(null);

  const isTimerFrozen =
    view !== "game" ||
    gameState?.status !== "playing" ||
    showMilestone ||
    shareOpen ||
    infoOpen;

  useEffect(() => {
    if (view !== "game") {
      pauseStartRef.current = null;
      return;
    }

    if (isTimerFrozen) {
      if (pauseStartRef.current === null) {
        pauseStartRef.current = performance.now();
      }
    } else if (pauseStartRef.current !== null) {
      lastMoveTimeRef.current += performance.now() - pauseStartRef.current;
      pauseStartRef.current = null;
    }
  }, [view, isTimerFrozen]);

  useEffect(() => {
    setSeedDate(getTodayUTC());

    try {
      const saved = localStorage.getItem(STORAGE_NAME_KEY);
      if (saved) setPlayerName(saved);
    } catch {
      return;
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

  const loadBestScores = useCallback((date: string, diff: Difficulty) => {
    const dailyKey = `${STORAGE_BEST_PREFIX}${date}_${diff}`;
    const allTimeKey = `${STORAGE_BEST_PREFIX}all_${diff}`;
    setDailyBest(readStoredBest(dailyKey));
    setAllTimeBest(readStoredBest(allTimeKey));
  }, []);

  const updateBestScores = useCallback(
    (date: string, diff: Difficulty, score: number) => {
      const dailyKey = `${STORAGE_BEST_PREFIX}${date}_${diff}`;
      const allTimeKey = `${STORAGE_BEST_PREFIX}all_${diff}`;

      setDailyBest((prev) => {
        if (score > prev) {
          writeStoredBest(dailyKey, score);
          return score;
        }
        return prev;
      });

      setAllTimeBest((prev) => {
        if (score > prev) {
          writeStoredBest(allTimeKey, score);
          return score;
        }
        return prev;
      });
    },
    [],
  );

  const handlePlayerNameChange = (name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem(STORAGE_NAME_KEY, name);
    } catch {
      return;
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    synth.setMuted(next);
  };

  const startGame = useCallback(
    (selectedDifficulty: Difficulty = difficulty) => {
      if (!seedDate) return;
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
      lastMoveTimeRef.current = performance.now();
      pauseStartRef.current = null;
      setGameState(initial);
      setScorePopups([]);
      setShowMilestone(false);
      setMilestoneDismissed(false);
      setShareOpen(false);
      loadBestScores(seedDate, selectedDifficulty);
      setView("game");
    },
    [difficulty, playerName, seedDate, loadBestScores],
  );

  const handleMove = useCallback(
    (direction: Direction) => {
      const current = gameStateRef.current;
      const prng = prngRef.current;
      if (
        !current ||
        !prng ||
        current.status !== "playing" ||
        showMilestone ||
        shareOpen ||
        infoOpen
      ) {
        return;
      }

      const now = performance.now();
      const deltaTenths =
        current.difficulty === "hard"
          ? Math.min(
              255,
              Math.max(0, Math.round((now - lastMoveTimeRef.current) / 100)),
            )
          : 0;

      const result = applyMove(current, direction, prng, deltaTenths);
      if (!result.moved) return;

      lastMoveTimeRef.current = now;
      gameStateRef.current = result.state;
      setGameState(result.state);
      updateBestScores(
        result.state.seedDate,
        result.state.difficulty,
        result.state.score,
      );

      if (result.scoreDelta > 0) {
        const id = popupIdRef.current++;
        setScorePopups((prev) => [
          ...prev.slice(-4),
          { id, value: result.scoreDelta },
        ]);
        window.setTimeout(() => {
          setScorePopups((prev) => prev.filter((p) => p.id !== id));
        }, 680);
      }

      const hasBigMerge = result.mergedValues.some((v) => v >= 256);
      if (hasBigMerge || result.decayedCount > 0) {
        setShakeKey((k) => k + 1);
      }

      if (result.mergedValues.length > 0) {
        synth.playMerge(result.mergedValues);
      } else {
        synth.playSlide();
      }

      if (result.decayedCount > 0) {
        synth.playDecay();
      }

      if (
        result.state.hasReached2048 &&
        !milestoneDismissed &&
        !current.hasReached2048
      ) {
        setShowMilestone(true);
      }

      if (result.state.status === "gameover") {
        synth.playGameOver();
      }
    },
    [milestoneDismissed, showMilestone, shareOpen, infoOpen, updateBestScores],
  );

  const togglePause = () => {
    const current = gameStateRef.current;
    if (!current || current.status === "gameover" || showMilestone) return;
    const nextStatus = current.status === "paused" ? "playing" : "paused";
    const updated: GameState = { ...current, status: nextStatus };
    gameStateRef.current = updated;
    setGameState(updated);
  };

  const handleContinueMilestone = () => {
    setMilestoneDismissed(true);
    setShowMilestone(false);
  };

  useEffect(() => {
    if (isTimerFrozen) return;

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
  }, [isTimerFrozen]);

  useEffect(() => {
    if (isTimerFrozen || gameState?.difficulty !== "hard") return;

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
          setShakeKey((k) => k + 1);
          synth.playDecay();
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [isTimerFrozen, gameState?.difficulty]);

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

      let working = current;
      let tickDecayed = 0;
      const deltaTenths =
        decodedRun.difficulty === "hard"
          ? (decodedRun.moveDeltas[replayStep] ?? 0)
          : 0;

      if (decodedRun.difficulty === "hard" && deltaTenths > 0) {
        const tickRes = tickRealTimeDecay(working, deltaTenths / 10);
        working = tickRes.state;
        tickDecayed = tickRes.decayedCount;
      }

      const dir = decodedRun.moves[replayStep];
      const res = applyMove(working, dir, prng, deltaTenths);
      replayStateRef.current = res.state;
      setReplayState(res.state);
      setReplayStep((s) => s + 1);

      if (res.mergedValues.length > 0) {
        synth.playMerge(res.mergedValues);
      } else if (res.moved) {
        synth.playSlide();
      }

      if (res.decayedCount + tickDecayed > 0) {
        synth.playDecay();
      }

      if (res.state.status === "gameover") {
        synth.playGameOver();
      }
    }, REPLAY_DELAY_MS[replaySpeed]);

    return () => window.clearTimeout(timer);
  }, [view, replayPlaying, replayStep, decodedRun, replaySpeed]);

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

  const cycleReplaySpeed = () => {
    const idx = REPLAY_SPEEDS.indexOf(replaySpeed);
    const next = REPLAY_SPEEDS[(idx + 1) % REPLAY_SPEEDS.length];
    setReplaySpeed(next);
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
    <main className="relative min-h-screen w-full bg-[#111110]">
      <CustomCursor />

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

      {view === "game" && gameState && (
        <div className="mx-auto flex min-h-screen w-full max-w-[492px] flex-col items-center justify-center px-4 py-6">
          <div className="mb-4 flex w-full items-center justify-between">
            <button
              type="button"
              onClick={() => setView("landing")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#292825] bg-[#181816] px-3 py-2 text-xs font-semibold text-stone-300 transition hover:border-[#3a3835] hover:text-[#f4f1ea]"
            >
              <ArrowLeft className="h-4 w-4" />
              Menu
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute audio" : "Mute audio"}
                className="rounded-xl border border-[#292825] bg-[#181816] p-2 text-stone-300 transition hover:border-[#3a3835] hover:text-[#f4f1ea]"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-red-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-orange-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                aria-label="How to play"
                className="rounded-xl border border-[#292825] bg-[#181816] p-2 text-stone-300 transition hover:border-[#3a3835] hover:text-[#f4f1ea]"
              >
                <Info className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={togglePause}
                disabled={gameState.status === "gameover" || showMilestone}
                aria-label={
                  gameState.status === "paused" ? "Resume game" : "Pause game"
                }
                className="rounded-xl border border-[#292825] bg-[#181816] p-2 text-stone-300 transition hover:border-[#3a3835] hover:text-[#f4f1ea] disabled:opacity-40"
              >
                {gameState.status === "paused" ? (
                  <Play className="h-4 w-4 fill-current text-orange-400" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => startGame(gameState.difficulty)}
                aria-label="Restart daily puzzle"
                className="rounded-xl border border-[#292825] bg-[#181816] p-2 text-stone-300 transition hover:border-[#3a3835] hover:text-[#f4f1ea]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-4 grid w-full grid-cols-4 gap-2">
            <div className="relative rounded-xl border border-[#292825] bg-[#181816] px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                Score
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-[#f4f1ea]">
                {gameState.score.toLocaleString()}
              </p>
              <div className="pointer-events-none absolute right-2.5 top-1">
                {scorePopups.map((popup) => (
                  <span
                    key={popup.id}
                    className="animate-score-float absolute right-0 top-0 text-xs font-bold tabular-nums text-orange-400"
                  >
                    +{popup.value}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#292825] bg-[#181816] px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                Today
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-stone-200">
                {dailyBest.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-[#292825] bg-[#181816] px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                Best
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-amber-400">
                {allTimeBest.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-[#292825] bg-[#181816] px-3 py-2.5">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                <Clock className="h-3 w-3" />
                Time
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-stone-200">
                {formatTime(gameState.elapsedSeconds)}
              </p>
            </div>
          </div>

          <Board
            tiles={gameState.tiles}
            status={gameState.status}
            score={gameState.score}
            maxTile={gameState.maxTile}
            shakeKey={shakeKey}
            showMilestone={showMilestone}
            onMove={handleMove}
            onResume={togglePause}
            onRestart={() => startGame(gameState.difficulty)}
            onShare={() => setShareOpen(true)}
            onContinueMilestone={handleContinueMilestone}
          />

          <p
            className={`mt-3 text-center text-xs text-stone-500 transition-opacity duration-300 ${
              gameState.moves.length > 0 ? "opacity-0" : "opacity-100"
            }`}
          >
            Use Arrow keys, WASD, or click &amp; drag on the board
          </p>

          <div className="mt-2 flex w-full items-center justify-between text-xs text-stone-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#f4f1ea]">
                {gameState.playerName}
              </span>
              <span className="text-stone-600">•</span>
              <span className="text-orange-400">
                {DIFFICULTY_CONFIGS[gameState.difficulty].label}
              </span>
              <span className="text-stone-600">•</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Calendar className="h-3 w-3 text-stone-500" />
                {gameState.seedDate}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#292825] bg-[#181816] px-2.5 py-1.5 font-semibold text-[#f4f1ea] transition hover:border-[#3a3835]"
            >
              <Share2 className="h-3.5 w-3.5 text-orange-400" />
              Share
            </button>
          </div>
        </div>
      )}

      {view === "replay" && decodedRun && replayState && (
        <div className="mx-auto flex min-h-screen w-full max-w-[492px] flex-col items-center justify-center px-4 py-6">
          <div className="mb-4 flex w-full items-center justify-between rounded-2xl border border-[#292825] bg-[#181816] px-4 py-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                Verified Daily Run
              </p>
              <p className="mt-0.5 text-sm font-bold text-[#f4f1ea]">
                {decodedRun.playerName}{" "}
                <span className="font-normal text-stone-400">
                  • {DIFFICULTY_CONFIGS[decodedRun.difficulty].label} •{" "}
                  {decodedRun.seedDate}
                </span>
              </p>
            </div>

            <div className="text-right">
              <p className="text-lg font-bold tabular-nums text-[#f4f1ea]">
                {decodedRun.verifiedScore.toLocaleString()}
              </p>
              <p className="text-xs tabular-nums text-stone-400">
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
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setReplayPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f4f1ea] px-3.5 py-2 text-xs font-semibold text-[#111110] transition hover:bg-white"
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
                onClick={cycleReplaySpeed}
                className="rounded-xl border border-[#292825] bg-[#181816] px-2.5 py-2 text-xs font-semibold tabular-nums text-stone-200 transition hover:border-[#3a3835]"
              >
                {replaySpeed}x
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute audio" : "Mute audio"}
                className="rounded-xl border border-[#292825] bg-[#181816] p-2 text-stone-200 transition hover:border-[#3a3835]"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-red-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-orange-400" />
                )}
              </button>

              <button
                type="button"
                onClick={restartReplay}
                aria-label="Restart replay"
                className="rounded-xl border border-[#292825] bg-[#181816] p-2 text-stone-200 transition hover:border-[#3a3835]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <span className="ml-1 text-xs tabular-nums text-stone-500">
                {replayStep}/{decodedRun.moves.length}
              </span>
            </div>

            <button
              type="button"
              onClick={exitReplayToLanding}
              className="rounded-xl border border-[#3a3835] bg-[#201f1d] px-3.5 py-2 text-xs font-semibold text-[#f4f1ea] transition hover:bg-[#2a2926]"
            >
              Play Today
            </button>
          </div>
        </div>
      )}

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
