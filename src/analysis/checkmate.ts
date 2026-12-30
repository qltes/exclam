import {
  type Chess,
  type Color,
  type PieceSymbol,
  type Square,
  SQUARES,
} from "chess.js";
import { loadFen } from "../chess960";
import { PIECE_NAMES } from "./material";

interface Piece {
  square: Square;
  type: PieceSymbol;
}

export interface MatingPiece extends Piece {
  givesCheck: boolean;
  // squares next to the king that it cant go to because of this piece
  covers: Square[];
}

// could deal with the check if that didnt open up another one
interface PinnedPiece extends Piece {
  canTake: boolean;
  pinnedBy: Piece;
}

export interface Checkmate {
  king: Square;
  // the ones giving check come first
  pieces: MatingPiece[];
  // next to the king but its own pieces are standing there
  blocked: Square[];
  pinned: PinnedPiece[];
}

export function explainMate(fen: string): Checkmate | undefined {
  const chess = loadFen(fen);
  if (!chess.isCheckmate()) return undefined;
  const loser = chess.turn();
  const winner = loser === "w" ? "b" : "w";
  const king = chess.findPiece({ type: "k", color: loser })[0]!;

  // the king hides the squares behind it from whatever gives check, so it has to go first
  chess.remove(king);
  const checkers = chess.attackers(king, winner);
  const pieces = new Map<Square, MatingPiece>(
    checkers.map((square) => [
      square,
      { ...pieceOn(chess, square), givesCheck: true, covers: [] },
    ]),
  );
  const blocked: Square[] = [];

  for (const square of SQUARES.filter((s) => isNextTo(s, king)).sort()) {
    if (chess.get(square)?.color === loser) {
      blocked.push(square);
      continue;
    }
    for (const from of chess.attackers(square, winner)) {
      const piece = pieces.get(from) ?? {
        ...pieceOn(chess, from),
        givesCheck: false,
        covers: [],
      };
      piece.covers.push(square);
      pieces.set(from, piece);
    }
  }

  return {
    king,
    pieces: [...pieces.values()],
    blocked,
    // taking or blocking one of two doesnt help
    pinned:
      checkers.length === 1
        ? pinnedDefenders(chess, king, checkers[0]!, loser)
        : [],
  };
}

// its mate, so anything that could still take or block the checker has to be pinned.
// with no king on the board chess.js lets the pinned ones move, so try them all and see
// which ones stop the check
function pinnedDefenders(
  chess: Chess,
  king: Square,
  checker: Square,
  loser: Color,
) {
  const winner = loser === "w" ? "b" : "w";
  // something has to stand there or its own rook could go straight through
  chess.put({ type: "n", color: loser }, king);
  const pinned = new Map<Square, PinnedPiece>();

  for (const move of chess.moves({ verbose: true })) {
    if (move.from === king) continue;
    chess.move(move);
    const attackers = chess.attackers(king, winner);
    if (!attackers.includes(checker)) {
      const canTake = chess.get(checker)?.color !== winner;
      if (canTake || !pinned.has(move.from)) {
        pinned.set(move.from, {
          square: move.from,
          type: move.piece,
          canTake,
          pinnedBy: pieceOn(chess, attackers[0]!),
        });
      }
    }
    chess.undo();
  }
  return [...pinned.values()];
}

const pieceOn = (chess: Chess, square: Square): Piece => ({
  square,
  type: chess.get(square)!.type,
});

function isNextTo(a: Square, b: Square) {
  const files = Math.abs(a.charCodeAt(0) - b.charCodeAt(0));
  const ranks = Math.abs(Number(a[1]) - Number(b[1]));
  return Math.max(files, ranks) === 1;
}

// everything below is written for the user

// american english puts a comma before the and
const list = new Intl.ListFormat("en-GB");
export const listSquares = (squares: Square[]) => list.format(squares);

const nameOf = ({ type, square }: Piece) => `${PIECE_NAMES[type]} on ${square}`;

export function coverText(piece: MatingPiece) {
  const does = [];
  if (piece.givesCheck) does.push("gives check");
  if (piece.covers.length) does.push(`covers ${listSquares(piece.covers)}`);
  const name = nameOf(piece);
  return `${name[0]!.toUpperCase()}${name.slice(1)}, ${does.join(" and ")}`;
}

export function whyCheckStands({ pieces, pinned }: Checkmate) {
  const checkers = pieces.filter((piece) => piece.givesCheck);
  const from = checkers.map((piece) => `the ${nameOf(piece)}`).join(" and ");
  if (checkers.length > 1) {
    return `It’s a double check, from ${from}, so only a king move could stop it.`;
  }
  if (pinned.length === 0) return `Nothing can take or block ${from}.`;
  return pinned
    .map(
      (piece) =>
        `The ${nameOf(piece)} could ${piece.canTake ? "take" : "block"} ${from}, but it’s pinned by the ${nameOf(piece.pinnedBy)}.`,
    )
    .join(" ");
}

// the short version for the banner. it only has room for two lines on a phone
export function mateSentence({ pieces, pinned }: Checkmate) {
  const checkers = pieces.filter((piece) => piece.givesCheck);
  if (pieces.every((piece) => piece.covers.length === 0)) {
    return "The king is boxed in by its own pieces.";
  }
  if (checkers.length > 1) {
    return "It’s a double check with no escape.";
  }
  const checker = PIECE_NAMES[checkers[0]!.type];
  if (pinned[0]) {
    return `The pinned ${PIECE_NAMES[pinned[0].type]} can’t ${pinned[0].canTake ? "take" : "block"} the ${checker}.`;
  }
  return `There’s no escape from the ${checker}.`;
}
