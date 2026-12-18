import { type Engine, startEngine } from "./stockfish";

let engine: Promise<Engine> | undefined;
let lastJob: Promise<unknown> = Promise.resolve();

// an engine can only think about one position at a time, so every job waits for the one
// before it. the engine itself starts with the first job, not when the page loads
export function withEngine<T>(
  signal: AbortSignal,
  job: (engine: Engine) => Promise<T>,
): Promise<T> {
  const turn = lastJob.then(async () => {
    // cancelled while it was still waiting
    signal.throwIfAborted();
    engine ??= startEngine();
    try {
      return await job(await engine);
    } catch (e) {
      // after a crash the next job gets a new one. being cancelled isnt a crash, and
      // checking the error itself matters because both can happen at the same time
      if (e !== signal.reason) engine = undefined;
      throw e;
    }
  });
  // a failed job shouldnt stop the ones behind it
  lastJob = turn.catch(() => {});
  return turn;
}
