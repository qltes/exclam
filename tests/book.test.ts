import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Book, findOpening } from "../src/analysis/book";
import { OPERA_GAME } from "../src/dev/sampleGames";
import { parsePgn } from "../src/import/pgn";

// the real file, so this also catches a broken build of it
const book = JSON.parse(readFileSync("public/openings.json", "utf8")) as Book;
const open = (pgn: string) => findOpening(parsePgn(pgn).plies, book);

describe("findOpening", () => {
  it("names the opera game", () => {
    expect(open(OPERA_GAME).name).toMatch(/^C41 Philidor Defense/);
  });

  it("doesnt name a position after a longer line that goes through it", () => {
    expect(open("1. e4").name).toBe("B00 King's Pawn Game");
  });

  it("counts book moves until the first one that isnt", () => {
    expect(open("1. e4 e5 2. Nf3 Nc6 3. Bb5 a6").bookPlies).toBe(6);
    expect(open("1. e4 e5 2. Ke2 a5 3. Ke1").bookPlies).toBeLessThan(5);
  });

  it("finds the same opening through a different move order", () => {
    const normal = open("1. d4 Nf6 2. c4 e6 3. Nc3 Bb4");
    const swapped = open("1. c4 e6 2. Nc3 Nf6 3. d4 Bb4");
    expect(normal.name).toMatch(/Nimzo-Indian/);
    expect(swapped).toEqual(normal);
  });

  it("is empty for a game that starts somewhere else", () => {
    const endgame =
      '[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]\n\n1. e4 *';
    expect(open(endgame)).toEqual({ name: undefined, bookPlies: 0 });
  });
});
