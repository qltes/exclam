import { describe, expect, it } from "vitest";
import { lineWinPct, whiteWinPct, winPct } from "../src/analysis/winPercent";
import type { EngineLine } from "../src/engine/uci";
import { formatEval } from "../src/format";

const WHITE = "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 30";
const BLACK = "6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 30";
const at = (fen: string, line: Partial<EngineLine>) => ({
  fen,
  depth: 16,
  lines: [{ multipv: 1, pv: ["e2e4"], ...line }],
});

describe("winPct", () => {
  it("is 50 when equal and mirrors around it", () => {
    expect(winPct(0)).toBe(50);
    expect(winPct(100)).toBeCloseTo(59.1, 1);
    expect(winPct(100) + winPct(-100)).toBeCloseTo(100);
  });

  it("flattens out, so the same 200 centipawns matter less when its already won", () => {
    expect(winPct(200) - winPct(0)).toBeGreaterThan(15);
    expect(winPct(1000) - winPct(800)).toBeLessThan(4);
  });

  it("stops at 10 pawns", () => {
    expect(winPct(4000)).toBe(winPct(1000));
    expect(winPct(1000)).toBeLessThan(100);
  });
});

it("counts mates as decided", () => {
  const line = { multipv: 1, pv: [] };
  expect(lineWinPct({ ...line, mate: 3 })).toBe(100);
  expect(lineWinPct({ ...line, mate: -3 })).toBe(0);
  expect(lineWinPct({ ...line, mate: 0 })).toBe(0);
});

it("flips to white's side when black is to move", () => {
  expect(whiteWinPct(at(WHITE, { scoreCp: 300 }))).toBeGreaterThan(50);
  expect(whiteWinPct(at(BLACK, { scoreCp: 300 }))).toBeLessThan(50);
});

it.each([
  [WHITE, { scoreCp: 142 }, "+1.4"],
  [BLACK, { scoreCp: 60 }, "−0.6"],
  [WHITE, { scoreCp: -3 }, "0.0"],
  [WHITE, { scoreCp: 1234 }, "+12"],
  [WHITE, { mate: 3 }, "M3"],
  [BLACK, { mate: 3 }, "−M3"],
  [BLACK, { mate: -1 }, "M1"],
  [BLACK, { mate: 0, pv: [] }, "1-0"],
  [WHITE, { mate: 0, pv: [] }, "0-1"],
  [WHITE, { scoreCp: 0, pv: [] }, "½-½"],
])("formats %s %j as %s", (fen, line, label) => {
  expect(formatEval(at(fen, line))).toBe(label);
});
