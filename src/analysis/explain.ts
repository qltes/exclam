import type { PieceSymbol } from "chess.js";
import { playUci, type PositionEval } from "../engine/uci";
import type { Ply } from "../import/types";
import type { Grade } from "./grades";
import { hangingPieces } from "./see";
import { isGettingMated } from "./winPercent";

const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

// a whole minor piece, anything less is too small to blame the move on
const MIN_HANGING = 3;

// one sentence about the move, written for the user
export function explainMove(
  ply: Ply,
  grade: Grade,
  before: PositionEval,
  after: PositionEval,
): string {
  switch (grade) {
    case "brilliant":
      return "A sound sacrifice.";
    case "great":
      return "The only good move here.";
    case "best":
      return "There was nothing better.";
    case "book":
      return "A known opening move.";
    case "forced":
      return "The only legal move.";
    default:
      return explainLoss(ply, before, after);
  }
}

// scores in before are for whoever made the move, scores in after are for the opponent
function explainLoss(ply: Ply, before: PositionEval, after: PositionEval) {
  const best = before.lines[0]!;
  const reply = after.lines[0]!;
  const bestSan = playUci(ply.fenBefore, best.pv[0]!).san;
  const wasGettingMated = (best.mate ?? 0) < 0;
  const isStillMating = isGettingMated(reply);

  if (reply.mate && reply.mate > 0 && !wasGettingMated) {
    return `${ply.san} allows mate in ${reply.mate}.`;
  }
  if (best.mate && best.mate > 0 && !isStillMating) {
    return `Missed mate in ${best.mate} with ${bestSan}.`;
  }

  // only when the engine would actually take it, otherwise its probably poisoned
  const target = reply.pv[0]?.slice(2, 4);
  const lost = hangingPieces(ply.fenAfter, ply.color).find(
    ({ square, loss }) => square === target && loss >= MIN_HANGING,
  );
  if (lost) return `${ply.san} leaves the ${PIECE_NAMES[lost.type]} hanging.`;

  return `${bestSan} was best.`;
}
