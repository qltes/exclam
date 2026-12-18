import { createStore, entries, get, set, values } from "idb-keyval";
import type { Accuracy } from "../analysis/accuracy";
import { ACCURACY } from "../analysis/config";
import type { PositionEval } from "../engine/uci";
import type { GameMeta } from "../import/types";

interface SavedGame {
  game: GameMeta;
  openedAt: number;
}

const games = createStore("exclam-games", "games");
const evals = createStore("exclam-evals", "evals");
const accuracies = createStore("exclam-accuracies", "accuracies");

export function saveGame(game: GameMeta) {
  const saved: SavedGame = { game, openedAt: Date.now() };
  return set(game.id, saved, games);
}

export async function loadGame(id: string) {
  return (await get<SavedGame>(id, games))?.game;
}

export async function recentGames(limit: number) {
  const saved = await values<SavedGame>(games);
  return saved
    .sort((a, b) => b.openedAt - a.openedAt)
    .slice(0, limit)
    .map(({ game }) => game);
}

// the depth is part of the key, so switching it doesnt throw away the other results
const evalsKey = (gameId: string, depth: number) => `${gameId}:${depth}`;

export function saveEvals(
  gameId: string,
  depth: number,
  positions: PositionEval[],
) {
  return set(evalsKey(gameId, depth), positions, evals);
}

export async function loadEvals(gameId: string, depth: number) {
  return (await get<PositionEval[]>(evalsKey(gameId, depth), evals)) ?? [];
}

// saved next to the evals so the game list can show it without grading every game again
export function saveAccuracy(gameId: string, accuracy: Accuracy) {
  return set(gameId, { ...accuracy, version: ACCURACY.version }, accuracies);
}

export async function loadAccuracies() {
  const saved = await entries<string, Accuracy & { version?: number }>(
    accuracies,
  );
  // ones from an older formula would look wrong next to the new ones, they come back
  // when the game is opened again
  return new Map<string, Accuracy>(
    saved.filter(([, { version }]) => version === ACCURACY.version),
  );
}
