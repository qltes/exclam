import { describe, expect, it } from "vitest";
import { gameAccuracy, moveAccuracy } from "../src/analysis/accuracy";
import type { MoveReview } from "../src/analysis/classify";
import { OPERA_GAME } from "../src/dev/sampleGames";
import { parsePgn } from "../src/import/pgn";

const { plies } = parsePgn(OPERA_GAME);
const lost = (points: number, grade: MoveReview["grade"] = "good") =>
  ({ grade, winBefore: 60, winAfter: 60 - points }) as MoveReview;

describe("moveAccuracy", () => {
  it.each([
    [0, 100],
    [5, 79.8],
    [10, 63.6],
    [50, 8.5],
  ])("losing %i%% is %f", (points, accuracy) => {
    expect(moveAccuracy(lost(points))).toBeCloseTo(accuracy, 1);
  });

  it("doesnt go over 100 when the score went up", () => {
    expect(moveAccuracy(lost(-5))).toBe(100);
  });
});

describe("gameAccuracy", () => {
  it("is 100 for perfect play, or for not having moved yet", () => {
    const { w, b } = gameAccuracy(plies, [lost(0), lost(0)]);
    expect(w).toBeCloseTo(100, 1);
    expect(b).toBeCloseTo(100, 1);
    expect(gameAccuracy(plies, [])).toEqual({ w: 100, b: 100 });
  });

  it("keeps the two players apart", () => {
    const { w, b } = gameAccuracy(plies, [
      lost(0),
      lost(20),
      lost(0),
      lost(20),
    ]);
    expect(w).toBeCloseTo(100, 1);
    expect(b).toBeLessThan(20);
  });

  it("is the average of your moves, squared", () => {
    const { w } = gameAccuracy(plies, [lost(0), lost(0), lost(10), lost(0)]);
    expect(w).toBeCloseTo(((100 + 63.6) / 2) ** 2 / 100, 0);
  });

  it("takes more off messy games than clean ones", () => {
    const clean = gameAccuracy(plies, [lost(1)]).w;
    const messy = gameAccuracy(plies, [lost(15)]).w;
    expect(moveAccuracy(lost(1)) - clean).toBeLessThan(5);
    expect(moveAccuracy(lost(15)) - messy).toBeGreaterThan(20);
  });

  it("leaves forced moves out", () => {
    const moves = [lost(0), lost(0), lost(40, "forced"), lost(0)];
    expect(gameAccuracy(plies, moves).w).toBeCloseTo(100, 1);
  });

  it("leaves book moves out", () => {
    const moves = [lost(0, "book"), lost(0), lost(10), lost(0)];
    expect(gameAccuracy(plies, moves).w).toBeCloseTo(
      moveAccuracy(lost(10)) ** 2 / 100,
      1,
    );
  });
});
