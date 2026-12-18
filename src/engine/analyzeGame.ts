import { Chess } from "chess.js";
import type { SearchLimits } from "../analysis/config";
import { withEngine } from "./queue";
import type { PositionEval } from "./uci";

// hands over each position as soon as its done, so the page can fill in while it works.
// the position after one move is the position before the next, so n moves are only
// n + 1 positions to look at
export async function* analyzeGame(
  fens: string[],
  limits: SearchLimits,
  signal: AbortSignal,
): AsyncGenerator<PositionEval> {
  await withEngine(signal, (engine) => engine.newGame());
  for (const fen of fens) {
    yield (
      finishedPosition(fen) ??
      (await withEngine(signal, (engine) => engine.search(fen, limits, signal)))
    );
  }
}

// with no legal moves left theres nothing to search, the rules already say who won
function finishedPosition(fen: string): PositionEval | undefined {
  const chess = new Chess(fen);
  if (chess.moves().length > 0) return undefined;
  const score = chess.isCheckmate() ? { mate: 0 } : { scoreCp: 0 };
  return { fen, depth: 0, lines: [{ multipv: 1, ...score, pv: [] }] };
}
