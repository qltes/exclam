import type { Color, PieceSymbol } from "chess.js";
import type { Ply } from "../import/types";

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

// how many pawns worth white is ahead by, negative when black is.
// counted from the board instead of from captures so promotions are included
export function materialLead(fen: string) {
  let lead = 0;
  for (const char of fen.split(" ")[0]!) {
    const value = PIECE_VALUES[char.toLowerCase() as PieceSymbol];
    // digits and slashes arent pieces. uppercase is white
    if (value) lead += char === char.toLowerCase() ? -value : value;
  }
  return lead;
}

const CAPTURE_ORDER = "pnbrq";

export function capturesBy(color: Color, plies: Ply[], currentPly: number) {
  return plies
    .slice(0, currentPly)
    .flatMap((ply) => (ply.color === color && ply.captured) || [])
    .sort((a, b) => CAPTURE_ORDER.indexOf(a) - CAPTURE_ORDER.indexOf(b));
}
