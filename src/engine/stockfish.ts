import type { SearchLimits } from "../analysis/config";
import { is960 } from "../chess960";
import { type EngineLine, parseInfo, type PositionEval } from "./uci";

export interface Engine {
  newGame: () => Promise<void>;
  search: (
    fen: string,
    limits: SearchLimits,
    signal: AbortSignal,
  ) => Promise<PositionEval>;
}

const ENGINE_URL = `${import.meta.env.BASE_URL}engine/stockfish`;
const START_TIMEOUT_MS = 20_000;

// stockfish runs in a worker, which is its own thread, so it can think at full speed
// without freezing the page. the only way to talk to it is sending text back and forth
export async function startEngine(): Promise<Engine> {
  await checkWasm();
  const worker = new Worker(`${ENGINE_URL}.js`);

  // sends some commands and resolves when the line that ends the answer shows up.
  // only one can be running at a time, queue.ts takes care of that
  function ask(
    commands: string[],
    end: string,
    onLine?: (line: string) => void,
  ) {
    return new Promise<void>((resolve, reject) => {
      worker.onerror = () => {
        worker.terminate();
        reject(new Error("the engine crashed"));
      };
      worker.onmessage = ({ data }: MessageEvent<string>) => {
        if (data.startsWith(end)) resolve();
        else onLine?.(data);
      };
      for (const command of commands) worker.postMessage(command);
    });
  }

  const tooSlow = setTimeout(
    () => worker.onerror?.(new ErrorEvent("error")),
    START_TIMEOUT_MS,
  );
  await ask(["uci"], "uciok");
  // hash is the memory for positions it already looked at, in mb
  await ask(["setoption name Hash value 32", "isready"], "readyok");
  clearTimeout(tooSlow);

  return {
    newGame: () => ask(["ucinewgame", "isready"], "readyok"),

    search: async (fen, { depth, maxMs }, signal) => {
      signal.throwIfAborted();
      const lines: EngineLine[] = [];
      let reached = 0;

      // "stop" still gets a bestmove back, so ask resolves normally and the engine is
      // ready for the next search
      const stop = () => worker.postMessage("stop");
      signal.addEventListener("abort", stop);
      await ask(
        [
          // the best two moves, the gap between them shows when there was only one good one
          "setoption name MultiPV value 2",
          // has to come before the position, it changes how castling moves are written
          `setoption name UCI_Chess960 value ${is960(fen)}`,
          `position fen ${fen}`,
          `go depth ${depth} movetime ${maxMs}`,
        ],
        "bestmove",
        (text) => {
          const info = parseInfo(text);
          if (!info) return;
          // every depth replaces the one before, so what stays is the deepest
          lines[info.line.multipv - 1] = info.line;
          if (info.line.multipv === 1) reached = info.depth;
        },
      );
      signal.removeEventListener("abort", stop);
      signal.throwIfAborted();

      return { fen, depth: reached, lines };
    },
  };
}

// when the .wasm is missing or broken the worker doesnt report anything, it just never
// answers. getting it here first turns that into a real error, and the worker then
// finds it in the browser cache
async function checkWasm() {
  const response = await fetch(`${ENGINE_URL}.wasm`);
  const type = response.headers.get("content-type");
  // a missing file can still be a 200, static hosts send index.html for unknown urls
  if (!response.ok || !type?.includes("wasm")) {
    throw new Error(`couldnt load the engine, got ${response.status} ${type}`);
  }
  await response.arrayBuffer();
}
