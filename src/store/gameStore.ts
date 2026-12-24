import type { Color, Square } from "chess.js";
import { create } from "zustand";
import { gameAccuracy } from "../analysis/accuracy";
import { findOpening, loadBook, type Opening } from "../analysis/book";
import { type MoveReview, reviewMoves } from "../analysis/classify";
import { DEPTH_PRESETS } from "../analysis/config";
import { loadEvals, loadGame, saveAccuracy, saveEvals } from "../db/cache";
import { analyzeGame } from "../engine/analyzeGame";
import type { PositionEval } from "../engine/uci";
import { parsePgn } from "../import/pgn";
import type { GameMeta, Ply } from "../import/types";
import { useSettingsStore } from "./settingsStore";

interface GameState {
  game?: GameMeta;
  plies: Ply[];
  // how many half-moves have been played, so 0 is the starting position
  currentPly: number;
  startClockMs?: number;
  orientation: Color;
  playing: boolean;
  error?: string;
  // evals[n] is the position after n half-moves, so evals[currentPly] is the one on the board
  evals: PositionEval[];
  // reviews[n] is the grade of plies[n]. not saved, its quick to work out from the evals
  // and that way changing config.ts works on games you already analyzed
  reviews: MoveReview[];
  opening?: Opening;
  analysis: "idle" | "running" | "paused" | "done" | "failed";
  tab: "review" | "moves";
  // the board shows the engines move instead of the one that got played
  showingBest: boolean;
  // the board shows why its checkmate, for every piece or only the one picked in the list
  showingWhy: boolean;
  whyPiece?: Square;
  load: (id: string) => Promise<void>;
  // picks up where it stopped, so its also how you continue after a pause
  analyze: () => Promise<void>;
  pauseAnalysis: () => void;
  goTo: (ply: number) => void;
  flip: () => void;
  togglePlaying: () => void;
  playNext: () => void;
  setTab: (tab: GameState["tab"]) => void;
  toggleBest: () => void;
  toggleWhy: () => void;
  // picking the same one again goes back to showing all of them
  pickWhyPiece: (square: Square) => void;
}

const WHY_OFF = { showingWhy: false, whyPiece: undefined };

// aborting these drops whatever is still on its way from an older load or analysis
let loading = new AbortController();
let analyzing = new AbortController();

export const useGameStore = create<GameState>()((set, get) => ({
  plies: [],
  evals: [],
  reviews: [],
  analysis: "idle",
  tab: "review",
  showingBest: false,
  showingWhy: false,
  currentPly: 0,
  orientation: "w",
  playing: false,

  load: async (id) => {
    if (get().game?.id === id) return;
    loading.abort();
    analyzing.abort();
    loading = new AbortController();
    const { signal } = loading;
    set({
      game: undefined,
      error: undefined,
      playing: false,
      showingBest: false,
      ...WHY_OFF,
      evals: [],
      reviews: [],
      opening: undefined,
      analysis: "idle",
    });

    const game = await loadGame(id);
    if (signal.aborted) return;
    if (!game) {
      set({ error: "This game isn’t saved on this device." });
      return;
    }
    try {
      const { plies, startClockMs } = parsePgn(game.pgn);
      set({
        game,
        plies,
        startClockMs,
        currentPly: 0,
        orientation: game.you ?? "w",
      });
    } catch (e) {
      set({ error: (e as Error).message });
      return;
    }
    await get().analyze();
  },

  analyze: async () => {
    const { game, plies } = get();
    if (!game || plies.length < 2) return;
    analyzing.abort();
    analyzing = new AbortController();
    const { signal } = analyzing;
    const limits = DEPTH_PRESETS[useSettingsStore.getState().depth];

    // every position gets saved as it comes in, so this can be all of them, or
    // however far it got before the tab was closed
    const [saved, book] = await Promise.all([
      loadEvals(game.id, limits.depth),
      loadBook(),
    ]);
    if (signal.aborted) return;
    const opening = findOpening(plies, book);
    const fens = [plies[0]!.fenBefore, ...plies.map((ply) => ply.fenAfter)];
    const remaining = fens.slice(saved.length);
    set({
      evals: saved,
      reviews: reviewMoves(plies, saved, opening.bookPlies),
      opening,
      analysis: remaining.length ? "running" : "done",
    });

    try {
      // nothing to do when it was all saved, and then the engine doesnt even start
      if (remaining.length) {
        for await (const position of analyzeGame(remaining, limits, signal)) {
          if (signal.aborted) return;
          const evals = [...get().evals, position];
          const reviews = reviewMoves(
            plies,
            evals,
            opening.bookPlies,
            get().reviews,
          );
          set({ evals, reviews });
          void saveEvals(game.id, limits.depth, evals);
        }
      }
      set({ analysis: "done" });
      void saveAccuracy(game.id, gameAccuracy(plies, get().reviews));
    } catch (e) {
      if (signal.aborted) return;
      console.error(e);
      set({ analysis: "failed" });
    }
  },

  pauseAnalysis: () => {
    analyzing.abort();
    set({ analysis: "paused" });
  },

  // going somewhere by hand stops autoplay
  goTo: (ply) =>
    set(({ plies }) => ({
      currentPly: Math.min(Math.max(ply, 0), plies.length),
      playing: false,
      showingBest: false,
      ...WHY_OFF,
    })),

  flip: () =>
    set(({ orientation }) => ({
      orientation: orientation === "w" ? "b" : "w",
    })),

  togglePlaying: () =>
    set(({ playing, currentPly, plies }) => ({
      playing: !playing,
      // pressing play at the end starts over
      currentPly: !playing && currentPly === plies.length ? 0 : currentPly,
      showingBest: false,
      ...WHY_OFF,
    })),

  playNext: () =>
    set(({ currentPly, plies }) => ({
      currentPly: currentPly + 1,
      playing: currentPly + 1 < plies.length,
    })),

  setTab: (tab) => set({ tab }),

  toggleBest: () =>
    set(({ showingBest }) => ({ showingBest: !showingBest, playing: false })),

  toggleWhy: () =>
    set(({ showingWhy }) => ({ ...WHY_OFF, showingWhy: !showingWhy })),

  pickWhyPiece: (square) =>
    set(({ whyPiece }) => ({
      whyPiece: whyPiece === square ? undefined : square,
    })),
}));

export const currentFen = ({ plies, currentPly }: GameState) =>
  currentPly === 0 ? plies[0]?.fenBefore : plies[currentPly - 1]?.fenAfter;
