import type { Color, PieceSymbol } from "chess.js";

export type Source = "chesscom" | "lichess" | "pgn";
export type Site = Exclude<Source, "pgn">;
export type TimeClass = "bullet" | "blitz" | "rapid" | "classical" | "daily";
export type Result = "1-0" | "0-1" | "1/2-1/2" | "*";

export interface Player {
  name: string;
  rating?: number;
}

export interface GameMeta {
  id: string;
  source: Source;
  url?: string;
  white: Player;
  black: Player;
  result: Result;
  timeClass?: TimeClass;
  endedAt?: number;
  openingName?: string;
  moveCount: number;
  pgn: string;
  // the position the game ended in, for the small boards in the lists
  finalFen?: string;
  // the side the searched player had, missing for pasted games and links
  you?: Color;
  // only set when it isnt standard chess, those get listed but cant be opened
  variant?: string;
}

// one half-move
export interface Ply {
  index: number;
  san: string;
  uci: string;
  color: Color;
  fenBefore: string;
  fenAfter: string;
  captured?: PieceSymbol;
  clockAfterMs?: number;
}

// loads the next page of older games and resolves to whether there are more after it.
// lichess streams, so onGames can get called many times for one page
export type LoadPage = (
  onGames: (games: GameMeta[]) => void,
) => Promise<boolean>;
