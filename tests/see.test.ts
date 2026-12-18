import { describe, expect, it } from "vitest";
import { hangingPieces, isSacrifice } from "../src/analysis/see";
import { OPERA_GAME } from "../src/dev/sampleGames";
import { parsePgn } from "../src/import/pgn";

const opera = parsePgn(OPERA_GAME).plies;

// the last move of a short pgn
const lastMove = (pgn: string) => parsePgn(pgn).plies.at(-1)!;
const from = (fen: string, move: string) =>
  lastMove(`[SetUp "1"]\n[FEN "${fen}"]\n\n${move} *`);

describe("hangingPieces", () => {
  it("finds nothing at the start", () => {
    expect(hangingPieces(opera[0]!.fenBefore, "w")).toEqual([]);
  });

  it("counts an undefended piece in full", () => {
    const fen = "4k3/8/8/3n4/4P3/8/8/4K3 w - - 0 1";
    expect(hangingPieces(fen, "b")).toEqual([
      { square: "d5", type: "n", loss: 3 },
    ]);
  });

  it("takes off what you win back", () => {
    // exd5 exd5 is a knight for a pawn
    const fen = "4k3/8/4p3/3n4/4P3/8/8/4K3 w - - 0 1";
    expect(hangingPieces(fen, "b")[0]?.loss).toBe(2);
  });

  it("knows a defended piece is safe from a bigger one", () => {
    const fen = "3rk3/8/8/3n4/8/8/8/3QK3 w - - 0 1";
    expect(hangingPieces(fen, "b")).toEqual([]);
  });

  it("ignores attackers that are pinned", () => {
    // the rook on e4 cant leave the e file, its king is behind it
    const fen = "4rk2/8/8/8/n3R3/8/8/4K3 w - - 0 1";
    expect(hangingPieces(fen, "b")).toEqual([]);
  });

  it("doesnt let a king take something defended", () => {
    const fen = "4k3/8/8/8/8/3b4/4n3/4K3 w - - 0 1";
    expect(hangingPieces(fen, "b")).toEqual([]);
  });

  it("works when its the sides own turn", () => {
    const fen = "4k3/8/8/3n4/4P3/8/8/4K3 b - - 0 1";
    expect(hangingPieces(fen, "b")[0]?.loss).toBe(3);
  });
});

describe("isSacrifice", () => {
  it("sees both of morphys", () => {
    expect(opera[18]!.san).toBe("Nxb5");
    expect(isSacrifice(opera[18]!)).toBe(true);
    expect(opera[30]!.san).toBe("Qb8+");
    expect(isSacrifice(opera[30]!)).toBe(true);
  });

  it("sees the greek gift", () => {
    expect(
      isSacrifice(
        from(
          "rnbq1rk1/pppnbppp/4p3/3pP3/3P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1",
          "1. Bxh7+",
        ),
      ),
    ).toBe(true);
  });

  it("counts hanging a knight by accident too, grading sorts that out", () => {
    expect(isSacrifice(lastMove("1. e4 e5 2. Nf3 d6 3. Nd4"))).toBe(true);
  });

  it.each([
    ["trading bishops", "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6"],
    ["trading queens", "1. e4 e5 2. d4 exd4 3. Qxd4 Qf6 4. Qxf6"],
    ["offering a queen trade", "1. e4 e5 2. d4 exd4 3. Qxd4 Qf6"],
    ["a quiet move", "1. e4 e5 2. Nf3"],
  ])("doesnt count %s", (_, pgn) => {
    expect(isSacrifice(lastMove(pgn))).toBe(false);
  });

  // 13... g6 traps the bishop on h7, and white attacks instead of saving it
  const IGNORED_BISHOP =
    "1. e4 d5 2. exd5 Qxd5 3. Nf3 Qd8 4. d4 c6 5. Bd3 e6 6. c4 Bd6 7. Be3 Nf6 8. O-O O-O 9. c5 Be7 10. Nc3 Nd5 11. Qc2 Nxe3 12. Bxh7+ Kh8 13. fxe3 g6 14. Ne5";

  it("counts leaving a piece to be taken on purpose", () => {
    expect(isSacrifice(lastMove(IGNORED_BISHOP))).toBe(true);
  });

  it("doesnt count it when you were in check and had no choice", () => {
    const fen = "4r3/pb1B3p/1pk5/3p4/3P2Q1/2q3P1/P6P/R5K1 b - - 1 31";
    expect(hangingPieces(fen, "b").some(({ square }) => square === "e8")).toBe(
      true,
    );
    expect(isSacrifice(from(fen, "31... Kc7"))).toBe(false);
  });

  it("doesnt count it when you hit something bigger back", () => {
    // the knight on d5 is attacked, but so is the queen now
    const fen =
      "r2q1rk1/pp2bpp1/2ppp2p/3n4/4P3/2P3Q1/PP3PPP/RNB1K2R b KQ - 0 15";
    expect(isSacrifice(from(fen, "15... Bh4"))).toBe(false);
  });

  it("doesnt count a promoted piece that gets taken", () => {
    expect(
      isSacrifice(from("r5k1/4P3/8/8/8/8/8/4K3 w - - 0 1", "1. e8=Q+")),
    ).toBe(false);
  });
});
