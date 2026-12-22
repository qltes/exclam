import type { EngineLine, PositionEval } from "../engine/uci";
import { MATE, MAX_CP, WIN_CURVE } from "./config";

// turns centipawns into a chance to win, 0 to 100, for whoever the score belongs to.
//
// centipawns on their own are misleading: going from +0 to +2 changes the game, going from
// +8 to +10 changes nothing. this is an s-curve, steep around 0 and flat at both ends, so
// equal steps in win% matter about equally. the exp part is a plain logistic function that
// runs from 0 to 1, the rest stretches it to 0..100 with 50 at cp = 0
export function winPct(cp: number) {
  const clamped = Math.min(Math.max(cp, -MAX_CP), MAX_CP);
  return 50 + 50 * (2 / (1 + Math.exp(-WIN_CURVE * clamped)) - 1);
}

export function lineWinPct({ scoreCp = 0, mate }: EngineLine) {
  // mate 0 is the side to move already being mated, so it counts as lost too
  if (mate !== undefined) return mate > 0 ? 100 : 0;
  return winPct(scoreCp);
}

// mate 0 is checkmate on the board already, only a missing one means theres no mate
export const isGettingMated = ({ mate }: EngineLine) =>
  mate !== undefined && mate <= 0;

// best is what you had, reply is the other sides score after your move. still having a slower
// mate is okay, but with a mate in 1 chess.com only lets you be one move late
export function passedUpMate({ mate = 0 }: EngineLine, reply: EngineLine) {
  if (mate <= 0) return false;
  if (!isGettingMated(reply)) return true;
  return mate === 1 && (reply.mate ?? 0) <= -MATE.slowed;
}

// the engine always scores for whoever is to move, so the same position is +100 or -100
// depending on the turn. anything on screen needs one fixed side, and thats white
export const isWhiteToMove = (fen: string) => fen.split(" ")[1] === "w";

export function whiteWinPct({ fen, lines }: PositionEval) {
  const pct = lineWinPct(lines[0]!);
  return isWhiteToMove(fen) ? pct : 100 - pct;
}
