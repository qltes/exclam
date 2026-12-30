import { countMoves, hashId } from "./pgn";
import { ImportError, request } from "./request";
import {
  canReview,
  CHESS960,
  type GameMeta,
  type LoadPage,
  type Result,
  type TimeClass,
} from "./types";

const PAGE_SIZE = 30;

interface LichessPlayer {
  user?: { name: string; id: string };
  rating?: number;
  aiLevel?: number;
}

interface LichessGame {
  id: string;
  variant: string;
  speed: string;
  status: string;
  createdAt: number;
  lastMoveAt: number;
  players: { white: LichessPlayer; black: LichessPlayer };
  winner?: "white" | "black";
  opening?: { name: string };
  lastFen?: string;
  pgn: string;
}

const TIME_CLASSES: Record<string, TimeClass> = {
  ultraBullet: "bullet",
  bullet: "bullet",
  blitz: "blitz",
  rapid: "rapid",
  classical: "classical",
  correspondence: "daily",
};

const UNFINISHED = [
  "created",
  "started",
  "aborted",
  "noStart",
  "unknownFinish",
];

export async function openLichess(username: string): Promise<LoadPage> {
  let firstPage: Response | undefined = await requestGames(username);
  let oldest = Infinity;

  return async (onGames) => {
    const page = firstPage ?? (await requestGames(username, oldest - 1));
    firstPage = undefined;

    let count = 0;
    try {
      for await (const line of readLines(page)) {
        const game = JSON.parse(line) as LichessGame;
        onGames([toGame(game, username)]);
        oldest = game.createdAt;
        count++;
      }
    } catch {
      // oldest already moved past the games that made it, so trying again picks up from there
      throw new ImportError("Lost the connection to lichess. Try again.");
    }
    return count === PAGE_SIZE;
  };
}

async function requestGames(username: string, until?: number) {
  const params = new URLSearchParams({
    max: String(PAGE_SIZE),
    pgnInJson: "true",
    clocks: "true",
    opening: "true",
    lastFen: "true",
  });
  // infinity means the first page died before any game came in
  if (until && Number.isFinite(until)) params.set("until", String(until));

  const name = encodeURIComponent(username);
  const response = await request(
    "lichess",
    `https://lichess.org/api/games/user/${name}?${params}`,
    "application/x-ndjson",
  );
  if (response.status !== 404) return response;

  // lichess also 404s this one for anything it thinks is a bot, even for real players,
  // so make sure the player is really missing before saying that
  const player = await request(
    "lichess",
    `https://lichess.org/api/user/${name}`,
  );
  throw new ImportError(
    player.ok
      ? "lichess wouldn’t share this player’s games. Paste a game link instead."
      : `No lichess player named “${username}”.`,
  );
}

// ndjson is one json object per line, but the chunks off the network can end anywhere,
// so the last unfinished line has to wait for the next chunk
async function* readLines(response: Response) {
  // for await works on the body too, but not in older safari
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (rest + decoder.decode(value, { stream: true })).split("\n");
    rest = lines.pop()!;
    yield* lines.filter((line) => line.trim());
  }
  if (rest.trim()) yield rest;
}

// game ids are 8 characters. the link a player sees has 4 more on the end that are
// private to them, and any link can be followed by /black or #move
export function lichessGameId(text: string) {
  return /lichess\.org\/(\w{8})(?:\w{4})?(?:[/?#]|$)/.exec(text)?.[1];
}

export async function fetchLichessGame(id: string): Promise<GameMeta> {
  const response = await request(
    "lichess",
    `https://lichess.org/game/export/${id}?clocks=true&pgnInJson=true&opening=true&lastFen=true`,
    "application/json",
  );
  if (response.status === 404) {
    throw new ImportError("There’s no lichess game at that link.");
  }
  const game = toGame((await response.json()) as LichessGame);
  if (!canReview(game)) {
    throw new ImportError("Exclam only reviews standard chess and Chess960.");
  }
  return game;
}

function toGame(game: LichessGame, username?: string): GameMeta {
  const { white, black } = game.players;
  const yourSide = white.user?.id === username?.toLowerCase() ? "w" : "b";

  return {
    id: hashId(`lichess${game.id}`),
    source: "lichess",
    url: `https://lichess.org/${game.id}`,
    white: { name: playerName(white), rating: white.rating },
    black: { name: playerName(black), rating: black.rating },
    result: readResult(game),
    timeClass: TIME_CLASSES[game.speed],
    endedAt: game.lastMoveAt,
    openingName: game.variant === CHESS960 ? "Chess960" : game.opening?.name,
    moveCount: countMoves(game.pgn),
    finalFen: game.lastFen,
    pgn: game.pgn,
    you: username ? yourSide : undefined,
    variant: game.variant === "standard" ? undefined : game.variant,
  };
}

function playerName({ user, aiLevel }: LichessPlayer) {
  if (user) return user.name;
  return aiLevel ? `Stockfish level ${aiLevel}` : "Anonymous";
}

function readResult({ winner, status }: LichessGame): Result {
  if (winner) return winner === "white" ? "1-0" : "0-1";
  return UNFINISHED.includes(status) ? "*" : "1/2-1/2";
}
