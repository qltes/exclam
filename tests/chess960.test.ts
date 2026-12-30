import { describe, expect, it } from "vitest";
import {
  castlingMoves,
  countLegalMoves,
  playMove,
  read960Fen,
} from "../src/chess960";

const NORMAL = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
// king on b1 and rooks on a1 and g1
const BACK_RANKS = "rkbnqbrn/pppppppp/8/8/8/8/PPPPPPPP/RKBNQBRN w";

const sans = (fen: string) => castlingMoves(fen).map(({ san }) => san);

describe("read960Fen", () => {
  it("turns the lichess and chess.com spelling into the same fen", () => {
    const fen = `${BACK_RANKS} GAga - 0 1`;
    expect(read960Fen(`${BACK_RANKS} KQkq - 0 1`)).toBe(fen);
    expect(read960Fen(fen)).toBe(fen);
  });

  it.each([
    ["the normal start", NORMAL],
    ["no castling left", "4k3/8/8/8/8/8/4P3/1R2K3 w - - 0 1"],
    ["KQkq with no rooks around", "4k3/8/8/8/8/8/4P3/1K6 w KQkq - 0 1"],
  ])("leaves %s alone", (_, fen) => {
    expect(read960Fen(fen)).toBeUndefined();
  });

  it("drops rights for rooks that arent there", () => {
    expect(read960Fen("4k3/8/8/8/8/8/8/1K4R1 w GAga - 0 1")).toBe(
      "4k3/8/8/8/8/8/8/1K4R1 w G - 0 1",
    );
  });
});

describe("castlingMoves", () => {
  it("puts the king and rook on the same squares as always", () => {
    const [short, long] = castlingMoves("4k3/8/8/8/8/8/8/RK4R1 w GA - 3 9");
    expect(short).toMatchObject({
      san: "O-O",
      lan: "b1g1",
      from: "b1",
      to: "g1",
      after: "4k3/8/8/8/8/8/8/R4RK1 b - - 4 9",
    });
    expect(long).toMatchObject({
      san: "O-O-O",
      lan: "b1a1",
      to: "c1",
      after: "4k3/8/8/8/8/8/8/2KR2R1 b - - 4 9",
    });
  });

  it("keeps the other sides rights and counts the move for black", () => {
    const [castle] = castlingMoves("1k4r1/8/8/8/8/8/8/1K5R b Hg - 0 9");
    expect(castle!.after).toBe("5rk1/8/8/8/8/8/8/1K5R w H - 1 10");
  });

  it("marks a check", () => {
    expect(sans("5k2/8/8/8/8/8/8/1K5R w H - 0 1")).toEqual(["O-O+"]);
  });

  it.each([
    ["a piece in the way", "4k3/8/8/8/8/8/8/1K2N1R1 w G - 0 1"],
    ["the king passes an attacked square", "3rk3/8/8/8/8/8/8/1K4R1 w G - 0 1"],
    ["the king is in check", "1r2k3/8/8/8/8/8/8/1K4R1 w G - 0 1"],
    // the king stays on c1, but the rook was all that blocked a1
    ["the rook leaves a check open", "4k3/8/8/8/8/8/8/rRK5 w B - 0 1"],
  ])("isnt allowed when %s", (_, fen) => {
    expect(sans(fen)).toEqual([]);
  });

  it("has nothing for normal games, chess.js does those", () => {
    expect(castlingMoves("4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1")).toEqual([]);
  });
});

// cant happen in normal chess, there the king could always just step to the side
it("counts castling when its the only legal move", () => {
  expect(countLegalMoves("4k3/8/b7/8/8/5p1p/5P1P/6KR w H - 0 1")).toBe(1);
});

describe("playMove", () => {
  const fen = "rk4r1/8/8/8/8/8/8/RK4R1 w GAga - 0 1";
  const rightsAfter = (move: string) => playMove(fen, move).after.split(" ")[2];

  it("loses the rights for a king move, a rook move and a taken rook", () => {
    expect(rightsAfter("Kb2")).toBe("ga");
    expect(rightsAfter("Rg2")).toBe("Aga");
    expect(rightsAfter("Rxg8+")).toBe("Aa");
  });

  it("tells castling apart from a king move to the same square", () => {
    const nextTo = "4k3/8/8/8/8/8/8/5K1R w H - 0 1";
    expect(playMove(nextTo, { from: "f1", to: "h1" }).san).toBe("O-O");
    expect(playMove(nextTo, { from: "f1", to: "g1" }).san).toBe("Kg1");
  });

  it("reads castling written with zeros or a !", () => {
    expect(playMove(fen, "0-0-0").to).toBe("c1");
    expect(playMove(fen, "O-O-O!").to).toBe("c1");
  });

  it("throws on an illegal move", () => {
    expect(() => playMove(fen, "Nf3")).toThrow("Invalid move");
  });
});
