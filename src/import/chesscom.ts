import { countMoves, hashId } from "./pgn";
import { ImportError, RateLimitError, request } from "./request";
import {
  CHESS960,
  type GameMeta,
  type LoadPage,
  type TimeClass,
} from "./types";

const RETRY_MS = 3000;

interface ChesscomPlayer {
  username: string;
  rating: number;
  result: string;
}

interface ChesscomGame {
  url: string;
  pgn?: string;
  fen: string;
  time_class: TimeClass;
  end_time: number;
  rules: string;
  white: ChesscomPlayer;
  black: ChesscomPlayer;
}

export async function openChesscom(username: string): Promise<LoadPage> {
  const name = encodeURIComponent(username.toLowerCase());
  const response = await get(
    `https://api.chess.com/pub/player/${name}/games/archives`,
  );
  if (response.status === 404) {
    throw new ImportError(`No chess.com player named “${username}”.`);
  }

  // one url per month the player was active, oldest first
  const { archives } = (await response.json()) as { archives: string[] };
  let remaining = archives.length;

  return async (onGames) => {
    const month = archives[remaining - 1];
    if (!month) return false;

    const { games } = (await (await get(month)).json()) as {
      games: ChesscomGame[];
    };
    onGames(
      games
        .sort((a, b) => b.end_time - a.end_time)
        .map((game) => toGame(game, username)),
    );
    // only move on once it worked, so a failed month can be retried
    remaining--;
    return remaining > 0;
  };
}

async function get(url: string) {
  try {
    return await request("chess.com", url);
  } catch (e) {
    if (!(e instanceof RateLimitError)) throw e;
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    return request("chess.com", url);
  }
}

function toGame(game: ChesscomGame, username: string): GameMeta {
  const { white, black } = game;
  // a few variants come without a pgn
  const pgn = game.pgn ?? "";

  return {
    id: hashId(`chesscom${game.url}`),
    source: "chesscom",
    url: game.url,
    white: { name: white.username, rating: white.rating },
    black: { name: black.username, rating: black.rating },
    result: readResult(white, black),
    timeClass: game.time_class,
    endedAt: game.end_time * 1000,
    openingName: game.rules === CHESS960 ? "Chess960" : readOpening(pgn),
    moveCount: countMoves(pgn),
    finalFen: game.fen,
    pgn,
    you: white.username.toLowerCase() === username.toLowerCase() ? "w" : "b",
    variant: game.rules === "chess" ? undefined : game.rules,
  };
}

// only a winner gets "win", everyone else gets the reason ("resigned", "stalemate"...)
function readResult(white: ChesscomPlayer, black: ChesscomPlayer) {
  if (white.result === "win") return "1-0";
  return black.result === "win" ? "0-1" : "1/2-1/2";
}

// the name is only in a url, with the moves stuck on the end in a few different ways:
// Closed-Sicilian-Defense-3...d6-4.Bg2, French-Variation...6.Nbd2-Be7, Modern-Defense-with-1-e4
export function readOpening(pgn: string) {
  const slug = /\[ECOUrl "[^"]*\/([^/"]+)"\]/.exec(pgn)?.[1];
  return slug?.replace(/(-with)?(-|\.{3})\d.*$/, "").replaceAll("-", " ");
}
