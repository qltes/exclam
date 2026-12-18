import { describe, expect, it } from "vitest";
import { OPERA_GAME } from "../src/dev/sampleGames";
import { countMoves, gameFromPgn, parsePgn } from "../src/import/pgn";

describe("parsePgn", () => {
  it("turns the opera game into plies", () => {
    const { plies } = parsePgn(OPERA_GAME);
    expect(plies).toHaveLength(33);
    expect(plies[0]).toMatchObject({ san: "e4", uci: "e2e4", color: "w" });
    expect(plies[30]).toMatchObject({ san: "Qb8+", uci: "b3b8", color: "w" });
    expect(plies[31]).toMatchObject({ san: "Nxb8", captured: "q" });
    plies.slice(1).forEach((ply, i) => {
      expect(ply.fenBefore).toBe(plies[i]!.fenAfter);
    });
  });

  it("reads clocks, with and without tenths", () => {
    const { plies, startClockMs } = parsePgn(
      '[TimeControl "180+2"]\n\n1. e4 {[%clk 0:02:58.9]} 1... e5 { [%eval 0.2] [%clk 1:00:03] } 2. Nf3 *',
    );
    expect(plies.map((ply) => ply.clockAfterMs)).toEqual([
      178_900,
      3_603_000,
      undefined,
    ]);
    expect(startClockMs).toBe(180_000);
  });

  it("ignores daily clocks, they arent time left", () => {
    const { plies, startClockMs } = parsePgn(
      '[TimeControl "1/86400"]\n\n1. e4 {[%clk 0:00:03]} *',
    );
    expect(plies[0]!.clockAfterMs).toBeUndefined();
    expect(startClockMs).toBeUndefined();
  });

  it("starts from a custom position", () => {
    const { plies } = parsePgn(
      '[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 b - - 0 20"]\n\n20... Kd7 21. e4 *',
    );
    expect(plies.map((ply) => ply.color)).toEqual(["b", "w"]);
  });

  it("keeps promotions in the uci move", () => {
    const { plies } = parsePgn(
      '[SetUp "1"]\n[FEN "8/4P1k1/8/8/8/8/8/4K3 w - - 0 1"]\n\n1. e8=N+ *',
    );
    expect(plies[0]!.uci).toBe("e7e8n");
  });

  it.each([
    ["1. e4 e5 2. Ke3", "Stopped at 2. Ke3, which"],
    ["1. e4 e5 2. Nf3 Nd4", "Stopped at 2... Nd4, which"],
    ["1. e4 e5 2. Nf3 Nc6 3. Bb9 a6", "Couldn’t read “Bb9” at move 3."],
    ["hello this is not a pgn", "doesn’t look like a PGN"],
    ['[Event "a"]\n\n1. e4 *\n\n[Event "b"]\n\n1. d4 *', "more than one game"],
  ])("explains what went wrong in %j", (pgn, message) => {
    expect(() => parsePgn(pgn)).toThrow(message);
  });
});

describe("gameFromPgn", () => {
  it("fills in names, date and length", () => {
    expect(gameFromPgn(OPERA_GAME)).toMatchObject({
      source: "pgn",
      white: { name: "Paul Morphy" },
      result: "1-0",
      moveCount: 17,
      endedAt: undefined,
    });
  });

  it("gives the same game the same id no matter the comments", () => {
    const plain = gameFromPgn("1. e4 e5 2. Nf3 *");
    const commented = gameFromPgn("1. e4 {best by test} e5 2. Nf3! *");
    expect(commented.id).toBe(plain.id);
    expect(gameFromPgn("1. e4 e5 2. Nc3 *").id).not.toBe(plain.id);
  });

  it("falls back to White and Black when the names are unknown", () => {
    const game = gameFromPgn("1. e4 e5 *");
    expect([game.white.name, game.black.name]).toEqual(["White", "Black"]);
  });

  it("rejects empty text and variants", () => {
    expect(() => gameFromPgn("")).toThrow("doesn’t look like a PGN");
    expect(() => gameFromPgn('[Variant "Atomic"]\n\n1. e4 e5 *')).toThrow(
      "not Atomic",
    );
  });
});

it("counts moves without parsing", () => {
  expect(countMoves(OPERA_GAME)).toBe(17);
  expect(
    countMoves('[Site "x"]\n\n1. e4 {[%clk 0:02:58.9]} 1... e5 {12. no} 1-0'),
  ).toBe(1);
});
