import { Chess } from "chess.js";

// uci is the text protocol every chess engine speaks. you send lines like
// "position fen ..." and "go depth 16", and it prints an "info" line every time it
// finishes looking one move deeper, then "bestmove" when its done

// scores are for the side to move, the way the engine sends them
export interface EngineLine {
  multipv: number;
  scoreCp?: number;
  mate?: number;
  // the moves it expects, in uci form like e2e4. empty when the game is already over
  pv: string[];
}

export interface PositionEval {
  fen: string;
  depth: number;
  // best line first
  lines: EngineLine[];
}

const INFO =
  /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) (?!lowerbound|upperbound).*? pv (.+)$/;

// returns nothing for lines without a usable score. that includes "upperbound" and
// "lowerbound" ones: the engine guesses a range to save time, and those only mean the
// real score is outside of it. it searches again right after and sends the exact one
export function parseInfo(text: string) {
  const match = INFO.exec(text);
  if (!match) return undefined;
  const [, depth, multipv, unit, score, pv] = match;

  const line: EngineLine = {
    multipv: Number(multipv),
    [unit === "cp" ? "scoreCp" : "mate"]: Number(score),
    pv: pv!.split(" "),
  };
  return { depth: Number(depth), line };
}

// plays an engine move like "e7e8q". the result has the readable name and the new position
export function playUci(fen: string, uci: string) {
  return new Chess(fen).move({
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    promotion: uci[4],
  });
}
