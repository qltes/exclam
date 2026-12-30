import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { loadFen } from "../chess960";
import type { Ply } from "../import/types";
import { BRILLIANT } from "./config";
import { PIECE_VALUES } from "./material";

// static exchange evaluation: if both sides keep capturing on one square, who comes out
// ahead and by how much? the engine doesnt tell you this, it only says a move is good,
// not that it was good because you gave up a queen

export interface HangingPiece {
  square: Square;
  type: PieceSymbol;
  // pawns worth the other side can win by taking it
  loss: number;
}

// the most the side to move can win by starting to capture on this square.
//
// each side takes with its cheapest piece, since that risks the least. what you win is the
// piece standing there minus whatever the other side wins by taking back, and thats the
// same question again from their side, so it calls itself. nobody has to capture, so when
// it would lose material the answer is 0, they just dont
function captureGain(chess: Chess, square: Square): number {
  const target = chess.get(square);
  if (!target || !captureWithCheapest(chess, square)) return 0;
  const gain = PIECE_VALUES[target.type] - captureGain(chess, square);
  chess.undo();
  return Math.max(0, gain);
}

// really plays the move instead of just counting attackers, so pinned pieces and kings
// walking into check are left out without any extra work
function captureWithCheapest(chess: Chess, square: Square) {
  const cost = (from: Square) => {
    const { type } = chess.get(from)!;
    // worth 0 in the table, but it can only ever be the last one to take
    return type === "k" ? Infinity : PIECE_VALUES[type];
  };
  const attackers = chess
    .attackers(square, chess.turn())
    .sort((a, b) => cost(a) - cost(b));

  for (const from of attackers) {
    try {
      chess.move({ from, to: square, promotion: "q" });
      return true;
    } catch {
      // illegal, so try the next one
    }
  }
  return false;
}

// which pieces the side could lose if the other side was to move. pawns dont count,
// theyre hanging all the time and its rarely what the game is about
export function hangingPieces(fen: string, side: Color): HangingPiece[] {
  const fields = fen.split(" ");
  // you cant take anything by castling, and chess.js doesnt know the 960 kind
  fields[2] = "-";
  if (fields[1] === side) {
    // pretend its the other sides turn. en passant only made sense for the real one
    fields[1] = side === "w" ? "b" : "w";
    fields[3] = "-";
  }
  const chess = new Chess(fields.join(" "));

  return chess
    .board()
    .flat()
    .filter((piece) => piece !== null)
    .filter(({ type, color }) => color === side && type !== "p" && type !== "k")
    .map(({ square, type }) => ({
      square,
      type,
      loss: captureGain(chess, square),
    }))
    .filter(({ loss }) => loss > 0);
}

// taking back, or taking something nobody defended. everyone finds these
export function isObviousCapture(ply: Ply, previous?: Ply) {
  if (!ply.captured) return false;
  if (previous?.captured && previous.to === ply.to) return true;
  const opponent = ply.color === "w" ? "b" : "w";
  return hangingPieces(ply.fenBefore, opponent).some(
    ({ square }) => square === ply.to,
  );
}

// did this move give up a piece on purpose, either by putting it where it can be taken or by
// leaving it there?
export function isSacrifice(ply: Ply) {
  const { uci, from, to, color, captured, fenBefore, fenAfter } = ply;
  // a new queen that gets taken right away only cost a pawn
  if (uci.length > 4) return false;

  // taking a queen and losing yours is a trade, so what you took has to come off
  const won = captured ? PIECE_VALUES[captured] : 0;
  const before = new Map(
    hangingPieces(fenBefore, color).map(({ square, loss }) => [
      square as string,
      loss,
    ]),
  );

  // compared piece by piece instead of as one total, so a piece that was hanging already
  // doesnt hide a new one
  return hangingPieces(fenAfter, color).some(({ square, loss }) => {
    if (loss - won < BRILLIANT.minSacrifice) return false;
    const cameFrom = square === to ? from : square;
    if (loss > (before.get(cameFrom) ?? 0)) return true;
    return square !== to && isIgnoredOnPurpose(ply, loss);
  });
}

// the piece was under attack already and you played something else instead of saving it
function isIgnoredOnPurpose({ color, fenBefore, fenAfter }: Ply, loss: number) {
  // in check you have to deal with that first, so it wasnt really a choice
  if (loadFen(fenBefore).inCheck()) return false;
  // hitting something just as big back isnt giving anything up, thats a trade
  const opponent = color === "w" ? "b" : "w";
  return !hangingPieces(fenAfter, opponent).some((piece) => piece.loss >= loss);
}
