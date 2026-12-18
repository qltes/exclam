import { describe, expect, it } from "vitest";
import { parseInfo } from "../src/engine/uci";

// all of these are copied from the real engine
describe("parseInfo", () => {
  it("reads a centipawn line", () => {
    expect(
      parseInfo(
        "info depth 15 seldepth 24 multipv 2 score cp 298 nodes 13456 nps 708210 hashfull 0 time 19 pv b3b7 f7f6 b7c8",
      ),
    ).toEqual({
      depth: 15,
      line: { multipv: 2, scoreCp: 298, pv: ["b3b7", "f7f6", "b7c8"] },
    });
  });

  it("reads mates for both sides", () => {
    const mating = parseInfo(
      "info depth 16 seldepth 4 multipv 1 score mate 2 nodes 16941 nps 705875 hashfull 1 time 24 pv b3b8 d7b8 d1d8",
    );
    const mated = parseInfo(
      "info depth 16 seldepth 3 multipv 1 score mate -1 nodes 32 nps 32000 hashfull 0 time 1 pv d7b8 d1d8",
    );
    expect(mating?.line).toMatchObject({ mate: 2 });
    expect(mated?.line).toMatchObject({ mate: -1 });
    expect(mated?.line.scoreCp).toBeUndefined();
  });

  it("keeps the promotion piece", () => {
    expect(
      parseInfo(
        "info depth 9 seldepth 9 multipv 1 score cp 900 nodes 1 nps 1 hashfull 0 time 1 pv e7e8q g7f6",
      )?.line.pv,
    ).toEqual(["e7e8q", "g7f6"]);
  });

  it.each([
    "info depth 16 seldepth 19 multipv 2 score cp 16 upperbound nodes 214777 nps 577357 hashfull 39 time 372 pv d2d4 g8f6",
    "info depth 16 seldepth 19 multipv 1 score cp -31 lowerbound nodes 214777 nps 577357 hashfull 39 time 372 pv d2d4",
    "info string Network replica 1: Local memory. Shared memory not supported by the OS. Local allocation fallback.",
    "info depth 0 score mate 0",
    "info depth 20 currmove e2e4 currmovenumber 1",
    "bestmove b3b8 ponder d7b8",
    "readyok",
  ])("skips %s", (text) => {
    expect(parseInfo(text)).toBeUndefined();
  });
});
