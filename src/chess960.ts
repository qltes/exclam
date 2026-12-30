import { Chess, type Color, type Move, type Square } from "chess.js";

// chess.js only castles with the king on e1 and the rooks in the corners, so 960 positions go
// into it without their castling rights and the castling happens in here instead.
//
// in a 960 fen the rights say which files the rooks are on, like HBhb instead of KQkq.
// thats also how everything else can tell its a 960 position, and stockfish reads both

export type PlayedMove = Pick<
  Move,
  "san" | "lan" | "color" | "from" | "to" | "captured" | "before" | "after"
>;

const FILES = "abcdefgh";

const castlingRights = (fen: string) => fen.split(" ")[2] ?? "-";

export const is960 = (fen: string) => /[a-h]/i.test(castlingRights(fen));

function withRights(fen: string, rights: string) {
  const fields = fen.split(" ");
  fields[2] = rights || "-";
  return fields.join(" ");
}

// for looking at a position. anything that needs every legal move has to add castlingMoves
export const loadFen = (fen: string) =>
  new Chess(is960(fen) ? withRights(fen, "-") : fen);

export const countLegalMoves = (fen: string) =>
  loadFen(fen).moves().length + castlingMoves(fen).length;

// chess.com writes HBhb already but lichess writes KQkq for 960 too, and there K is just the
// rook furthest to the right. returns nothing when castling works like in a normal game
export function read960Fen(fen: string): string | undefined {
  const rights = castlingRights(fen);
  const rows = fen
    .split(" ")[0]!
    .split("/")
    .map((row) => row.replace(/\d/g, (empty) => " ".repeat(Number(empty))));

  let normal = !is960(fen);
  const files = [...rights].map((right) => {
    const isWhite = colorOf(right) === "w";
    const row = (isWhite ? rows.at(-1) : rows[0])!;
    const king = row.indexOf(isWhite ? "K" : "k");
    const rook = isWhite ? "R" : "r";
    const side = right.toUpperCase();
    let file = FILES.indexOf(right.toLowerCase());
    if (side === "K") file = row.lastIndexOf(rook);
    if (side === "Q") file = row.indexOf(rook);

    // some fens say KQkq no matter whats on the board
    if (king < 0 || row[file] !== rook) return "";
    if ((side === "K" && file < king) || (side === "Q" && file > king)) {
      return "";
    }
    if (king !== 4 || (file !== 0 && file !== 7)) normal = false;
    return isWhite ? FILES[file]!.toUpperCase() : FILES[file]!;
  });
  if (normal) return undefined;
  return withRights(loadFen(withRights(fen, "-")).fen(), files.join(""));
}

const colorOf = (right: string): Color =>
  right === right.toUpperCase() ? "w" : "b";

const rookSquare = (right: string) =>
  (right.toLowerCase() + (colorOf(right) === "w" ? "1" : "8")) as Square;

// the king always ends up on the c or g file and the rook right next to it, no matter where
// they started. lan is the king taking its own rook because thats how stockfish writes it,
// f1g1 could also be a normal king move
export function castlingMoves(fen: string): PlayedMove[] {
  if (!is960(fen)) return [];
  const board = loadFen(fen);
  const color = board.turn();
  const opponent = color === "w" ? "b" : "w";
  if (board.inCheck()) return [];

  const [, , rights, , halfMoves, moveNumber] = fen.split(" ");
  const own = [...rights!].filter((right) => colorOf(right) === color);
  return own.flatMap((right) => {
    const king = board.findPiece({ type: "k", color })[0]!;
    const rook = rookSquare(right);
    const kingside = rook > king;
    const rank = king[1]!;
    const kingTo = ((kingside ? "g" : "c") + rank) as Square;
    const rookTo = ((kingside ? "f" : "d") + rank) as Square;

    const inTheWay = squaresBetween(king, rook, kingTo, rookTo).some(
      (square) => square !== king && square !== rook && board.get(square),
    );
    const throughCheck = squaresBetween(king, kingTo).some((square) =>
      board.isAttacked(square, opponent),
    );
    if (inTheWay || throughCheck) return [];

    const castled = loadFen(fen);
    castled.remove(king);
    castled.remove(rook);
    castled.put({ type: "k", color }, kingTo);
    castled.put({ type: "r", color }, rookTo);
    // the rook can be the only thing blocking a check from the side
    if (castled.isAttacked(kingTo, opponent)) return [];

    const left = [...rights!].filter((other) => colorOf(other) !== color);
    const after = [
      castled.fen().split(" ")[0],
      opponent,
      left.join("") || "-",
      "-",
      Number(halfMoves) + 1,
      Number(moveNumber) + (color === "b" ? 1 : 0),
    ].join(" ");
    const next = loadFen(after);
    const check = next.isCheckmate() ? "#" : next.inCheck() ? "+" : "";
    return {
      san: (kingside ? "O-O" : "O-O-O") + check,
      lan: king + rook,
      color,
      from: king,
      to: kingTo,
      before: fen,
      after,
    };
  });
}

// every square from the leftmost to the rightmost one, theyre all on the same rank
function squaresBetween(...squares: Square[]) {
  const files = squares.map((square) => FILES.indexOf(square[0]!));
  return [...FILES.slice(Math.min(...files), Math.max(...files) + 1)].map(
    (file) => (file + squares[0]![1]) as Square,
  );
}

// takes the written move like "Nf3" or the squares, and throws when its illegal
export function playMove(
  fen: string,
  move: string | { from: string; to: string; promotion?: string },
): PlayedMove {
  if (!is960(fen)) return loadFen(fen).move(move);

  const name =
    typeof move === "string"
      ? move.replace(/[+#!?]+$/, "").replaceAll("0", "O")
      : move.from + move.to;
  const castling = castlingMoves(fen).find(
    ({ san, lan }) => lan === name || san.replace(/[+#]$/, "") === name,
  );
  if (castling) return castling;

  const played = loadFen(fen).move(move);
  // a right is gone once the king moves or anything leaves or lands on the rooks square
  const rights = [...castlingRights(fen)].filter(
    (right) =>
      !(played.piece === "k" && colorOf(right) === played.color) &&
      rookSquare(right) !== played.from &&
      rookSquare(right) !== played.to,
  );
  return {
    ...played,
    before: fen,
    after: withRights(played.after, rights.join("")),
  };
}
