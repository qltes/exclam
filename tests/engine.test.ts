import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
const MATED = "1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17";
const LIMITS = { depth: 16, maxMs: 5000 };

const info = (depth: number, multipv: number, cp: number, extra = "") =>
  `info depth ${depth} seldepth 9 multipv ${multipv} score cp ${cp} ${extra}nodes 1 nps 1 hashfull 0 time 1 pv e2e4 e7e5`;

// answers the setup commands by itself, searches are finished by hand from the test
class FakeWorker {
  static latest: FakeWorker;
  static started = 0;
  sent: string[] = [];
  onmessage?: (e: { data: string }) => void;
  onerror?: (e: unknown) => void;
  terminate = vi.fn();

  constructor() {
    FakeWorker.latest = this;
    FakeWorker.started++;
  }

  postMessage(command: string) {
    this.sent.push(command);
    if (command === "uci") this.say("uciok");
    if (command === "isready") this.say("readyok");
    if (command === "stop") this.say("bestmove e2e4");
  }

  say(...lines: string[]) {
    queueMicrotask(() => lines.forEach((data) => this.onmessage?.({ data })));
  }

  get searches() {
    return this.sent.filter((command) => command.startsWith("go"));
  }
}

const wasm = (type = "application/wasm") =>
  new Response("", { headers: { "content-type": type } });

// the queue keeps its engine in the module, so every test needs a fresh copy
let withEngine: typeof import("../src/engine/queue").withEngine;
let analyzeGame: typeof import("../src/engine/analyzeGame").analyzeGame;

beforeEach(async () => {
  FakeWorker.started = 0;
  vi.stubGlobal("Worker", FakeWorker);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => wasm()),
  );
  vi.resetModules();
  ({ withEngine } = await import("../src/engine/queue"));
  ({ analyzeGame } = await import("../src/engine/analyzeGame"));
});

afterEach(() => vi.unstubAllGlobals());

const search = (fen: string, signal = new AbortController().signal) =>
  withEngine(signal, (engine) => engine.search(fen, LIMITS, signal));

const untilSearching = (count: number) =>
  vi.waitFor(() => expect(FakeWorker.latest.searches).toHaveLength(count));

describe("searching", () => {
  it("keeps the deepest exact score of each line", async () => {
    const result = search(START);
    await vi.waitFor(() => expect(FakeWorker.started).toBe(1));
    await untilSearching(1);
    FakeWorker.latest.say(
      info(15, 1, 20),
      info(15, 2, 10),
      info(16, 1, 35),
      info(16, 2, 99, "upperbound "),
      info(16, 2, 12),
      "bestmove e2e4",
    );
    expect(await result).toMatchObject({
      fen: START,
      depth: 16,
      lines: [{ scoreCp: 35 }, { scoreCp: 12 }],
    });
    expect(FakeWorker.latest.searches[0]).toBe("go depth 16 movetime 5000");
  });

  it("only turns 960 on for 960 positions", async () => {
    const first = search("4k3/8/8/8/8/8/8/1K4R1 w G - 0 1");
    const second = search(START);
    await vi.waitFor(() => expect(FakeWorker.started).toBe(1));
    for (const count of [1, 2]) {
      await untilSearching(count);
      FakeWorker.latest.say(info(16, 1, 1), "bestmove e2e4");
    }
    await Promise.all([first, second]);
    expect(
      FakeWorker.latest.sent.filter((command) => command.includes("960")),
    ).toEqual([
      "setoption name UCI_Chess960 value true",
      "setoption name UCI_Chess960 value false",
    ]);
  });

  it("runs one search at a time on one engine", async () => {
    const first = search(START);
    const second = search(AFTER_E4);
    await vi.waitFor(() => expect(FakeWorker.started).toBe(1));
    await untilSearching(1);
    expect(FakeWorker.latest.sent).not.toContain(`position fen ${AFTER_E4}`);

    FakeWorker.latest.say(info(16, 1, 1), "bestmove e2e4");
    await first;
    await untilSearching(2);
    FakeWorker.latest.say(info(16, 1, 2), "bestmove e7e5");
    expect((await second).fen).toBe(AFTER_E4);
    expect(FakeWorker.started).toBe(1);
  });

  it("stops when cancelled and can still search after", async () => {
    const controller = new AbortController();
    const cancelled = search(START, controller.signal);
    await vi.waitFor(() => expect(FakeWorker.started).toBe(1));
    await untilSearching(1);
    controller.abort();
    await expect(cancelled).rejects.toThrow("aborted");
    expect(FakeWorker.latest.sent).toContain("stop");

    const next = search(AFTER_E4);
    await untilSearching(2);
    FakeWorker.latest.say(info(16, 1, 5), "bestmove e7e5");
    expect((await next).lines[0]?.scoreCp).toBe(5);
    expect(FakeWorker.started).toBe(1);
  });

  it("starts a new engine after a crash", async () => {
    const crashed = search(START);
    await vi.waitFor(() => expect(FakeWorker.started).toBe(1));
    await untilSearching(1);
    FakeWorker.latest.onerror?.({});
    await expect(crashed).rejects.toThrow("crashed");

    const next = search(START);
    await vi.waitFor(() => expect(FakeWorker.started).toBe(2));
    await untilSearching(1);
    FakeWorker.latest.say(info(16, 1, 5), "bestmove e2e4");
    await expect(next).resolves.toBeDefined();
  });

  it("fails right away when the wasm is missing", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(wasm("text/html"));
    await expect(search(START)).rejects.toThrow("couldnt load the engine");
    expect(FakeWorker.started).toBe(0);
  });

  it("doesnt hold on to an engine that failed while its job got cancelled", async () => {
    const controller = new AbortController();
    vi.mocked(fetch).mockImplementationOnce(async () => {
      controller.abort();
      return wasm("text/html");
    });
    await expect(search(START, controller.signal)).rejects.toThrow();

    const next = search(START);
    await vi.waitFor(() => expect(FakeWorker.started).toBe(1));
    await untilSearching(1);
    FakeWorker.latest.say(info(16, 1, 5), "bestmove e2e4");
    await expect(next).resolves.toBeDefined();
  });
});

it("doesnt ask the engine about a finished game", async () => {
  const { signal } = new AbortController();
  const evals = [];
  for await (const position of analyzeGame([MATED], LIMITS, signal)) {
    evals.push(position);
  }
  expect(evals).toMatchObject([{ lines: [{ mate: 0, pv: [] }] }]);
  expect(FakeWorker.latest.searches).toHaveLength(0);
});
