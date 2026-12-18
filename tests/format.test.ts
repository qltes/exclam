import { expect, it } from "vitest";
import { capturesBy, materialLead } from "../src/analysis/material";
import { OPERA_GAME } from "../src/dev/sampleGames";
import { formatAge, formatClock } from "../src/format";
import { parsePgn } from "../src/import/pgn";

it.each([
  [0, "0:00"],
  [9_900, "0:09"],
  [178_900, "2:58"],
  [3_603_000, "1:00:03"],
])("formats %i ms on the clock", (ms, text) => {
  expect(formatClock(ms)).toBe(text);
});

it("formats how long ago a game was", () => {
  const now = new Date(2026, 11, 17, 15, 0).getTime();
  const at = (...date: [number, number, number, number]) =>
    formatAge(new Date(...date).getTime(), now);
  expect(formatAge(now - 5000, now)).toBe("1m ago");
  expect(at(2026, 11, 17, 13)).toBe("2h ago");
  expect(at(2026, 11, 16, 23)).toBe("Yesterday");
  expect(at(2026, 11, 3, 12)).toBe("Dec 3");
  expect(at(2025, 11, 3, 12)).toBe("Dec 3, 2025");
});

it("tracks captures and material", () => {
  const { plies } = parsePgn(OPERA_GAME);
  expect(materialLead(plies[0]!.fenBefore)).toBe(0);
  // after 10. Nxb5 cxb5 morphy has given a knight for a pawn
  expect(materialLead(plies[19]!.fenAfter)).toBe(-2);
  expect(capturesBy("w", plies, 19)).toEqual(["p", "p", "b"]);
  expect(capturesBy("b", plies, 20)).toEqual(["p", "n", "n"]);
});
