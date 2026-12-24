import { describe, expect, it } from "vitest";
import {
  type MoveReview,
  reviewMove,
  reviewMoves,
} from "../src/analysis/classify";
import { explainMove } from "../src/analysis/explain";
import { keyMoments } from "../src/analysis/keyMoments";
import { OPERA_GAME } from "../src/dev/sampleGames";
import type { EngineLine, PositionEval } from "../src/engine/uci";
import { parsePgn } from "../src/import/pgn";
import type { Ply } from "../src/import/types";

type Score = Pick<EngineLine, "scoreCp" | "mate">;
const cp = (scoreCp: number): Score => ({ scoreCp });

const opera = parsePgn(OPERA_GAME).plies;
const played = (pgn: string) => parsePgn(pgn).plies.at(-1)!;
const from = (fen: string, move: string) =>
  played(`[SetUp "1"]\n[FEN "${fen}"]\n\n${move} *`);

// scores go in the way the engine sends them: before is for the player, after is for the
// opponent. best is the engines move and second is how good the next one was
function review(
  ply: Ply,
  before: Score,
  after: Score,
  {
    best = "a1a1",
    second = before,
    reply = "a1a1",
    ...rest
  }: {
    best?: string;
    second?: Score;
    reply?: string;
    previousPly?: Ply;
    previous?: MoveReview;
    inBook?: boolean;
  } = {},
) {
  const evals = {
    before: {
      fen: ply.fenBefore,
      depth: 16,
      lines: [
        { multipv: 1, ...before, pv: [best] },
        { multipv: 2, ...second, pv: ["b1b1"] },
      ],
    },
    after: {
      fen: ply.fenAfter,
      depth: 16,
      lines: [{ multipv: 1, ...after, pv: [reply] }],
    },
  };
  return { ...reviewMove({ ply, inBook: false, ...evals, ...rest }), ...evals };
}

const quiet = played("1. e4 e5 2. Nf3");
const slip = { pointsLost: 0.15 } as MoveReview;

describe("grades", () => {
  it.each([
    [0, "best"],
    [-10, "excellent"],
    [-40, "good"],
    [-70, "inaccuracy"],
    [-90, "mistake"],
    [-180, "mistake"],
    [-400, "blunder"],
  ])("going from 0 to %i is %s", (after, grade) => {
    expect(review(quiet, cp(0), cp(-after)).grade).toBe(grade);
  });

  it("judges by win chance, not centipawns", () => {
    expect(review(quiet, cp(900), cp(-700)).grade).not.toBe("blunder");
    expect(review(quiet, cp(100), cp(100)).grade).toBe("mistake");
  });

  it("gives the engines move best even if the next search disagrees", () => {
    expect(review(quiet, cp(50), cp(20), { best: "g1f3" }).grade).toBe("best");
  });

  it("is great when nothing else came close", () => {
    const only = { best: "g1f3", second: cp(-300) };
    expect(review(quiet, cp(0), cp(0), only).grade).toBe("great");
    expect(review(quiet, cp(0), cp(0), { ...only, best: "d2d4" }).grade).toBe(
      "best",
    );
  });

  it("is great to find the one move that cashes in on their slip", () => {
    const only = { best: "g1f3", second: cp(-150) };
    expect(review(quiet, cp(0), cp(0), { ...only, previous: slip }).grade).toBe(
      "great",
    );
    expect(review(quiet, cp(0), cp(0), only).grade).toBe("best");
  });

  it("isnt great to take back or take something for free", () => {
    const only = { second: cp(-300) };
    const [, takes] = parsePgn(
      "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 dxc6",
    ).plies.slice(-2);
    expect(
      review(takes!, cp(0), cp(0), {
        ...only,
        best: "d7c6",
        previousPly: parsePgn("1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6").plies.at(
          -1,
        ),
      }).grade,
    ).toBe("best");
    const free = played("1. e4 e5 2. Nf3 d6 3. Nd4 exd4");
    expect(
      review(free, cp(300), cp(-300), { ...only, best: "e5d4" }).grade,
    ).toBe("best");
  });

  it("is a miss when you let them off the hook", () => {
    const won = [cp(400), cp(0)] as const;
    expect(review(quiet, ...won, { previous: slip }).grade).toBe("miss");
    expect(review(quiet, ...won).grade).toBe("blunder");
    // from winning to losing is worse than a miss
    expect(review(quiet, cp(400), cp(400), { previous: slip }).grade).toBe(
      "blunder",
    );
  });

  it("is book while in the opening and forced with one legal move", () => {
    expect(review(quiet, cp(0), cp(0), { inBook: true }).grade).toBe("book");
    const onlyMove = played(
      '[SetUp "1"]\n[FEN "7k/8/6K1/8/8/8/8/R7 b - - 0 1"]\n\n1... Kg8 *',
    );
    expect(review(onlyMove, cp(-900), cp(900), { inBook: true }).grade).toBe(
      "forced",
    );
  });

  it("isnt book when the book line is just bad", () => {
    const damiano = played("1. e4 e5 2. Nf3 f6");
    const book = { inBook: true };
    expect(review(damiano, cp(-20), cp(30), book).grade).toBe("book");
    expect(review(damiano, cp(-20), cp(150), book).grade).toBe("mistake");
  });

  it("is a mistake to walk into a quick mate, even in a game thats already lost", () => {
    expect(review(quiet, cp(-1500), { mate: 3 }).grade).toBe("mistake");
    // one a bit further off still costs something
    expect(review(quiet, cp(-1500), { mate: 5 }).grade).toBe("good");
    // a slow one is just a bad position getting worse
    expect(review(quiet, cp(-1500), { mate: 9 }).grade).toBe("excellent");
  });

  it("counts making a mate come sooner, even when it was coming anyway", () => {
    // the same mate is still the best you can do
    expect(review(quiet, { mate: -3 }, { mate: 3 }).grade).toBe("best");
    expect(review(quiet, { mate: -3 }, { mate: 2 }).grade).toBe("excellent");
    expect(review(quiet, { mate: -7 }, { mate: 2 }).grade).toBe("mistake");
  });

  it("is a miss to pass up a quick mate", () => {
    expect(review(quiet, { mate: 3 }, cp(-2000)).grade).toBe("miss");
    // a different mate still wins, just not the fastest way
    expect(review(quiet, { mate: 3 }, { mate: -4 }).grade).toBe("excellent");
    // same for a mate in 2 that got a lot slower, only a mate in 1 is stricter
    expect(review(quiet, { mate: 2 }, { mate: -7 }).grade).toBe("excellent");
    // and a long one is easy to not see
    expect(review(quiet, { mate: 8 }, cp(-2000)).grade).toBe("excellent");
  });
});

describe("two mates in 1, playing the one the engine didnt list first", () => {
  const mates = [
    {
      color: "white",
      ply: from("6k1/5ppp/8/8/8/8/8/RR4K1 w - - 0 1", "1. Rb8#"),
      best: "a1a8",
    },
    {
      color: "black",
      ply: from("rr4k1/8/8/8/8/8/5PPP/6K1 b - - 0 1", "1... Rb1#"),
      best: "a8a1",
    },
  ];

  it.each(mates)("is still best for $color", ({ ply, best }) => {
    expect(review(ply, { mate: 1 }, { mate: 0 }, { best }).grade).toBe("best");
  });

  it.each(mates)("doesnt say $color missed a mate", ({ ply, best }) => {
    const { before, after } = review(ply, { mate: 1 }, { mate: 0 }, { best });
    // the grade is passed in, so this fails on its own if only explain.ts is wrong
    expect(explainMove(ply, "miss", before, after)).not.toContain(
      "Missed mate",
    );
  });
});

// the engine wants Rb8# for white and Rb1# for black. the scores are what stockfish gives
describe.each([
  {
    color: "white",
    fen: "7k/R7/8/8/8/8/8/1RR3K1 w - - 0 1",
    best: "b1b8",
    missed: "Missed mate in 1 with Rb8#.",
    stillOne: "1. Kg2",
    slower: [
      { move: "1. Ra6", mate: -2 },
      { move: "1. Ra2", mate: -3 },
    ],
    otherMate: "1. Rc8#",
  },
  {
    color: "black",
    fen: "1rr3k1/8/8/8/8/8/r7/7K b - - 0 1",
    best: "b8b1",
    missed: "Missed mate in 1 with Rb1#.",
    stillOne: "1... Kg7",
    slower: [
      { move: "1... Ra3", mate: -2 },
      { move: "1... Ra7", mate: -3 },
    ],
    otherMate: "1... Rc1#",
  },
])(
  "$color not playing the engines mate in 1",
  ({ fen, best, missed, stillOne, slower, otherMate }) => {
    const play = (move: string, mate: number) => {
      const ply = from(fen, move);
      return { ply, ...review(ply, { mate: 1 }, { mate }, { best }) };
    };

    it("is excellent when its still mate in 1", () => {
      const { ply, grade, before, after } = play(stillOne, -1);
      expect(grade).toBe("excellent");
      expect(explainMove(ply, grade, before, after)).not.toContain("Missed");
    });

    it.each(slower)(
      "is a miss when the mate gets slower, $move",
      ({ move, mate }) => {
        expect(play(move, mate).grade).toBe("miss");
      },
    );

    it.each(slower)("names the mate you missed, $move", ({ move, mate }) => {
      const { ply, before, after } = play(move, mate);
      // the grade is passed in, so this fails on its own if only explain.ts is wrong
      expect(explainMove(ply, "miss", before, after)).toBe(missed);
    });

    it("is best to give a different mate", () => {
      const { ply, grade, before, after } = play(otherMate, 0);
      expect(grade).toBe("best");
      expect(explainMove(ply, grade, before, after)).toBe(
        "There’s no escape from the rook.",
      );
    });
  },
);

describe("brilliant", () => {
  const [knight, queen] = [opera[18]!, opera[30]!];

  it("is a sacrifice that works", () => {
    expect(review(knight, cp(423), cp(-410)).grade).toBe("brilliant");
  });

  it("isnt when it loses, is hopeless or was already won", () => {
    expect(review(knight, cp(423), cp(0)).grade).toBe("blunder");
    expect(review(knight, cp(-300), cp(300)).grade).not.toBe("brilliant");
    expect(review(knight, cp(900), cp(-900)).grade).not.toBe("brilliant");
  });

  it("counts a sacrifice that forces mate, even though its already won", () => {
    const second = cp(226);
    expect(
      review(queen, { mate: 2 }, { mate: -1 }, { best: "b3b8", second }).grade,
    ).toBe("brilliant");
  });

  it("can be ignoring a piece thats already lost, like chess.com says here", () => {
    const attack = played(
      "1. e4 d5 2. exd5 Qxd5 3. Nf3 Qd8 4. d4 c6 5. Bd3 e6 6. c4 Bd6 7. Be3 Nf6 8. O-O O-O 9. c5 Be7 10. Nc3 Nd5 11. Qc2 Nxe3 12. Bxh7+ Kh8 13. fxe3 g6 14. Ne5",
    );
    expect(review(attack, cp(490), cp(-440)).grade).toBe("brilliant");
  });

  it("isnt leaving a piece hanging when it just loses the piece", () => {
    const forgot = played("1. e4 e5 2. Nf3 d6 3. Nd4 a6 4. h3");
    expect(review(forgot, cp(40), cp(300)).grade).toBe("blunder");
  });

  it("isnt just hanging a knight", () => {
    const hung = played("1. e4 e5 2. Nf3 d6 3. Nd4");
    expect(review(hung, cp(40), cp(300)).grade).toBe("blunder");
  });

  it("isnt an even trade", () => {
    const trade = played("1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6");
    expect(review(trade, cp(20), cp(-20)).grade).toBe("best");
  });
});

describe("reviewMoves", () => {
  const evals = opera.slice(0, 5).map(({ fenBefore }): PositionEval => ({
    fen: fenBefore,
    depth: 16,
    lines: [{ multipv: 1, scoreCp: 0, pv: ["a1a1"] }],
  }));

  it("needs the position after a move to grade it", () => {
    expect(reviewMoves(opera, evals, 2).map(({ grade }) => grade)).toEqual([
      "book",
      "book",
      "best",
      "best",
    ]);
    expect(reviewMoves(opera, [], 2)).toEqual([]);
  });

  it("gives the same answer one by one as all at once", () => {
    const first = reviewMoves(opera, evals.slice(0, 3), 2);
    const rest = reviewMoves(opera, evals, 2, first);
    expect(rest).toEqual(reviewMoves(opera, evals, 2));
    expect(rest[0]).toBe(first[0]);
  });
});

describe("explanations", () => {
  const explain = (
    ply: Ply,
    ...args: Parameters<typeof review> extends [unknown, ...infer R] ? R : never
  ) => {
    const { grade, before, after } = review(ply, ...args);
    return explainMove(ply, grade, before, after);
  };

  it("names the mate you allowed", () => {
    const ply = played("1. f3 e5 2. g4");
    expect(explain(ply, cp(-100), { mate: 1 }, { best: "d2d4" })).toBe(
      "g4 allows mate in 1.",
    );
  });

  it("names the mate you missed", () => {
    const ply = played("1. f3 e5 2. g4 d5");
    expect(explain(ply, { mate: 1 }, cp(-100), { best: "d8h4" })).toBe(
      "Missed mate in 1 with Qh4#.",
    );
  });

  it("names the piece you left hanging", () => {
    const ply = played("1. e4 e5 2. Nf3 d6 3. Nd4");
    const moves = { best: "d2d4", reply: "e5d4" };
    expect(explain(ply, cp(40), cp(300), moves)).toBe(
      "Nd4 leaves the knight hanging.",
    );
  });

  it("falls back to the best move", () => {
    const moves = { best: "d2d4", reply: "b8c6" };
    expect(explain(quiet, cp(40), cp(200), moves)).toBe("d4 was best.");
  });

  it("doesnt blame you for a mate that was coming anyway", () => {
    const moves = { best: "d2d4", reply: "b8c6" };
    const { before, after } = review(quiet, { mate: -3 }, { mate: 1 }, moves);
    expect(explainMove(quiet, "good", before, after)).toBe("d4 was best.");
  });
});

describe("keyMoments", () => {
  const at = (grade: MoveReview["grade"], pointsLost = 0) =>
    ({ grade, pointsLost }) as MoveReview;

  it("skips ordinary moves", () => {
    const game = [at("book"), at("blunder", 0.3), at("good"), at("great")];
    expect(keyMoments(game)).toEqual([1, 3]);
  });

  it("keeps the worst six in order, and never drops a brilliant one", () => {
    const game = [
      at("mistake", 0.11),
      at("brilliant"),
      ...[0.5, 0.2, 0.4, 0.3, 0.6, 0.12].map((lost) => at("blunder", lost)),
    ];
    expect(keyMoments(game)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
