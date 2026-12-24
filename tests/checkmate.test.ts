import type { Color } from "chess.js";
import { describe, expect, it } from "vitest";
import {
  coverText,
  explainMate,
  mateSentence,
  whyCheckStands,
} from "../src/analysis/checkmate";
import { explainMove } from "../src/analysis/explain";
import { OPERA_GAME } from "../src/dev/sampleGames";
import type { PositionEval } from "../src/engine/uci";
import { parsePgn } from "../src/import/pgn";

const opera = parsePgn(OPERA_GAME).plies.at(-1)!;

// every position is written with white giving mate, this turns it into the same one for black
function swapColors(fen: string) {
  const swapped = [...fen.split(" ")[0]!]
    .map((c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()))
    .join("");
  return `${swapped.split("/").reverse().join("/")} w - - 0 1`;
}

// flips the squares in anything, also inside a sentence
const flipRanks = (text: string) =>
  text.replace(/\b([a-h])([1-8])\b/g, (_, file, rank) => `${file}${9 - rank}`);

describe.each<{ winner: string; color: Color }>([
  { winner: "white", color: "w" },
  { winner: "black", color: "b" },
])("checkmate by $winner", ({ color }) => {
  const at = color === "w" ? (text: string) => text : flipRanks;
  const squares = (list: string) => list.split(" ").filter(Boolean).map(at);

  function explain(fen: string) {
    const mate = explainMate(color === "w" ? fen : swapColors(fen))!;
    return {
      mate,
      king: mate.king,
      checks: mate.pieces.filter((p) => p.givesCheck).map((p) => p.square),
      covers: Object.fromEntries(
        mate.pieces.map(({ square, covers }) => [square, new Set(covers)]),
      ),
      blocked: new Set(mate.blocked),
    };
  }
  const covering = (expected: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(expected).map(([from, list]) => [
        at(from),
        new Set(squares(list)),
      ]),
    );

  it("back rank, and the rook covers the square behind the king", () => {
    const { mate, ...found } = explain("4R1k1/5ppp/8/8/8/8/8/6K1 b - - 0 1");
    expect(found).toEqual({
      king: at("g8"),
      checks: squares("e8"),
      covers: covering({ e8: "f8 h8" }),
      blocked: new Set(squares("f7 g7 h7")),
    });
    expect(whyCheckStands(mate)).toBe(
      at("Nothing can take or block the rook on e8."),
    );
    expect(mateSentence(mate)).toBe("There’s no escape from the rook.");
  });

  it("smothered, every square is blocked and none are covered", () => {
    const { mate, ...found } = explain("6rk/5Npp/8/8/8/8/8/6K1 b - - 0 1");
    expect(found).toEqual({
      king: at("h8"),
      checks: squares("f7"),
      covers: covering({ f7: "" }),
      blocked: new Set(squares("g7 g8 h7")),
    });
    expect(whyCheckStands(mate)).toBe(
      at("Nothing can take or block the knight on f7."),
    );
    expect(mateSentence(mate)).toBe("The king is boxed in by its own pieces.");
  });

  it("double check", () => {
    const { mate, ...found } = explain(
      "3qkb2/3p1p2/5N2/8/8/8/8/4R1K1 b - - 0 1",
    );
    expect(found.covers).toEqual(covering({ e1: "e7", f6: "" }));
    expect(new Set(found.checks)).toEqual(new Set(squares("e1 f6")));
    expect(found.blocked).toEqual(new Set(squares("d7 d8 f7 f8")));
    // the queen could take the knight, but that still leaves the rook
    expect(mate.pinned).toEqual([]);
    const why = whyCheckStands(mate);
    expect(why).toMatch(/^It’s a double check/);
    expect(why).toContain(at("the rook on e1"));
    expect(why).toContain(at("the knight on f6"));
    expect(mateSentence(mate)).toBe("It’s a double check with no escape.");
  });

  it("a pinned piece that could take", () => {
    const { mate, covers } = explain("2Q1k3/4np2/8/8/8/8/8/4R1K1 b - - 0 1");
    // the rook only pins, the knight is in its way
    expect(covers).toEqual(covering({ c8: "d7 d8 f8" }));
    expect(whyCheckStands(mate)).toBe(
      at(
        "The knight on e7 could take the queen on c8, but it’s pinned by the rook on e1.",
      ),
    );
    expect(mateSentence(mate)).toBe("The pinned knight can’t take the queen.");
  });

  it("a pinned piece that could block", () => {
    const { mate } = explain("2Q1k3/4bp2/8/8/8/8/8/4R1K1 b - - 0 1");
    expect(whyCheckStands(mate)).toBe(
      at(
        "The bishop on e7 could block the queen on c8, but it’s pinned by the rook on e1.",
      ),
    );
    expect(mateSentence(mate)).toBe("The pinned bishop can’t block the queen.");
  });

  it("the opera game", () => {
    const { mate, ...found } = explain(opera.fenAfter);
    expect(found).toEqual({
      king: at("e8"),
      checks: squares("d8"),
      covers: covering({ d8: "d7", g5: "d8 e7" }),
      blocked: new Set(squares("f7 f8")),
    });
    expect(whyCheckStands(mate)).toBe(
      at("Nothing can take or block the rook on d8."),
    );
    expect(mate.pieces.map(coverText)).toEqual([
      at("Rook on d8, gives check and covers d7"),
      at("Bishop on g5, covers d8 and e7"),
    ]);
  });

  it("a king can cover squares too, like the one its queen is on", () => {
    const { covers } = explain("7k/6Q1/5K2/8/8/8/8/8 b - - 0 1");
    expect(covers).toEqual(covering({ g7: "g8 h7", f6: "g7" }));
  });

  it("a rook cant block from the other side of its own king", () => {
    const { mate } = explain("R3k2r/3ppp2/8/8/8/8/8/6K1 b - - 0 1");
    expect(mate.pinned).toEqual([]);
  });
});

it("lists three squares the way youd say them", () => {
  const { pieces } = explainMate("2Q1k3/4np2/8/8/8/8/8/4R1K1 b - - 0 1")!;
  expect(coverText(pieces[0]!)).toBe(
    "Queen on c8, gives check and covers d7, d8 and f8",
  );
});

it("is nothing when its only check or stalemate", () => {
  expect(explainMate("4R1k1/5pp1/8/8/8/8/8/6K1 b - - 0 1")).toBeUndefined();
  expect(explainMate("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1")).toBeUndefined();
});

it("uses the short sentence for the move, whatever its grade is", () => {
  const position = {} as PositionEval;
  for (const grade of ["best", "great", "forced"] as const) {
    expect(explainMove(opera, grade, position, position)).toBe(
      "There’s no escape from the rook.",
    );
  }
});
