import { Chess } from "chess.js";
import { is960, playMove, type PlayedMove, read960Fen } from "../chess960";
import { CHESS960, type GameMeta, type Ply, type Result } from "./types";

// message is written for the user
export class PgnError extends Error {}

interface ParsedGame {
  plies: Ply[];
  headers: Record<string, string>;
  startClockMs?: number;
}

interface PgnMoves {
  headers: Record<string, string>;
  moves: { move: PlayedMove; comment?: string }[];
}

const MANY_GAMES = "That’s more than one game. Paste one at a time.";
const NOT_A_PGN =
  "That doesn’t look like a PGN. Copy the whole game, moves included.";

export function parsePgn(pgn: string): ParsedGame {
  const start = find960Start(pgn);
  const { moves, headers } = start ? read960(pgn, start) : readNormal(pgn);

  // daily games store the time spent on the move here, not the time left
  const isDaily = headers.TimeControl?.includes("/");
  const plies = moves.map(({ move, comment }, index) => ({
    index,
    san: move.san,
    uci: move.lan,
    from: move.from,
    to: move.to,
    color: move.color,
    fenBefore: move.before,
    fenAfter: move.after,
    captured: move.captured,
    clockAfterMs: isDaily ? undefined : readClock(comment),
  }));

  const hasClocks = plies.some((ply) => ply.clockAfterMs !== undefined);
  const baseSeconds = /^\d+/.exec(headers.TimeControl ?? "")?.[0];
  return {
    plies,
    headers,
    startClockMs:
      hasClocks && baseSeconds ? Number(baseSeconds) * 1000 : undefined,
  };
}

function find960Start(pgn: string) {
  const fen = /\[FEN\s+"([^"]+)"\]/i.exec(pgn)?.[1];
  try {
    return fen && read960Fen(fen);
  } catch {
    throw new PgnError(NOT_A_PGN);
  }
}

function readNormal(pgn: string): PgnMoves {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch (e) {
    throw new PgnError(describeFailure(pgn, chess.fen(), e as Error));
  }
  // chess.js keys comments by the position they come after. the fen has the move
  // number in it, so even a repeated position only matches its own move
  const comments = new Map(
    chess.getComments().map(({ fen, comment }) => [fen, comment]),
  );
  return {
    headers: chess.getHeaders(),
    moves: chess
      .history({ verbose: true })
      .map((move) => ({ move, comment: comments.get(move.after) })),
  };
}

const HEADER = /\[(\w+)\s+"((?:\\.|[^"\\])*)"\]/g;
// a comment, the edge of a side line, or a word
const TOKEN = /\{([^}]*)\}|;.*|[()]|[^\s(){};]+/g;
const NOT_A_MOVE = /^([()$;*!?]|1-0|0-1|1\/2)/;

// loadPgn cant castle in 960, so these get read and played one move at a time
function read960(pgn: string, start: string): PgnMoves {
  if (hasManyGames(pgn)) throw new PgnError(MANY_GAMES);
  const headers = Object.fromEntries(
    [...pgn.matchAll(HEADER)].map(([, name, value]) => [name!, value!]),
  );

  const moves: PgnMoves["moves"] = [];
  let fen = start;
  let sideLines = 0;
  for (const [token, comment] of pgn.replace(HEADER, "").matchAll(TOKEN)) {
    if (token === "(") sideLines++;
    else if (token === ")") sideLines--;
    if (sideLines > 0) continue;

    const last = moves.at(-1);
    if (comment !== undefined) {
      if (last) last.comment = (last.comment ?? "") + comment;
      continue;
    }
    // the number can be stuck to the move, like 1.e4
    const san = token.replace(/^\d+(\.+|$)/, "");
    if (!san || NOT_A_MOVE.test(san)) continue;
    try {
      const move = playMove(fen, san);
      moves.push({ move });
      fen = move.after;
    } catch {
      throw new PgnError(illegalMove(fen, san));
    }
  }
  return { moves, headers };
}

function readClock(comment: string | undefined) {
  const match = /\[%clk\s+(\d+):(\d+):([\d.]+)\]/.exec(comment ?? "");
  if (!match) return undefined;
  const [, hours, minutes, seconds] = match.map(Number);
  return Math.round((hours! * 3600 + minutes! * 60 + seconds!) * 1000);
}

const hasManyGames = (pgn: string) =>
  (pgn.match(/^\[Event /gm)?.length ?? 0) > 1;

function illegalMove(fen: string, san: string) {
  const [, turn, , , , moveNumber] = fen.split(" ");
  const dots = turn === "w" ? "." : "...";
  return `Stopped at ${moveNumber}${dots} ${san}, which isn’t a legal move there.`;
}

function describeFailure(
  pgn: string,
  fen: string,
  error: Error & { location?: { start: { offset: number } } },
) {
  if (hasManyGames(pgn)) return MANY_GAMES;

  // chess.js plays the moves as it goes, so on an illegal one its still sitting
  // on the last good position
  const illegal = /^Invalid move in PGN: (.+)$/.exec(error.message)?.[1];
  if (illegal) return illegalMove(fen, illegal);

  // anything else is a syntax error that only has an offset, so find the word its inside
  const offset = error.location?.start.offset ?? 0;
  const start = pgn.slice(0, offset).search(/\S*$/);
  const word = /^\S*/.exec(pgn.slice(start))?.[0];
  const moveNumber = [...pgn.slice(0, start).matchAll(/(\d+)\./g)].at(-1)?.[1];
  return word && moveNumber
    ? `Couldn’t read “${word}” at move ${moveNumber}.`
    : NOT_A_PGN;
}

export function gameFromPgn(pgn: string): GameMeta {
  const { plies, headers } = parsePgn(pgn);
  const first = plies[0];
  if (!first) throw new PgnError(NOT_A_PGN);

  const variant = headers.Variant ?? "Standard";
  const named960 = /^(chess ?960|fische(r ?)?random)$/i.test(variant);
  if (!named960 && !/^(standard|from position)$/i.test(variant)) {
    throw new PgnError(
      `Exclam only reviews standard chess and Chess960, not ${variant}.`,
    );
  }
  const chess960 = named960 || is960(first.fenBefore);

  return {
    id: hashId(first.fenBefore + plies.map((ply) => ply.san).join(" ")),
    source: "pgn",
    white: {
      name: known(headers.White) ?? "White",
      rating: Number(headers.WhiteElo) || undefined,
    },
    black: {
      name: known(headers.Black) ?? "Black",
      rating: Number(headers.BlackElo) || undefined,
    },
    result: (headers.Result ?? "*") as Result,
    endedAt: readDate(headers.UTCDate ?? headers.Date),
    openingName: chess960 ? "Chess960" : known(headers.Opening),
    moveCount: Math.ceil(plies.length / 2),
    finalFen: plies.at(-1)!.fenAfter,
    pgn,
    variant: chess960 ? CHESS960 : undefined,
  };
}

// "?" is how a pgn says it doesnt know
function known(header: string | undefined) {
  return header === "?" ? undefined : header;
}

function readDate(date: string | undefined) {
  const match = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(date ?? "");
  if (!match) return undefined;
  const [, year, month, day] = match.map(Number);
  // noon, so it doesnt land on the day before in timezones behind utc
  return Date.UTC(year!, month! - 1, day, 12);
}

// parsing a few hundred games just to count moves is slow, the last move number is enough
export function countMoves(pgn: string) {
  const moves = pgn.slice(pgn.indexOf("\n\n")).replace(/\{[^}]*\}/g, "");
  return Number([...moves.matchAll(/(\d+)\./g)].at(-1)?.[1] ?? 0);
}

// 64 bit fnv-1a. short, not crypto, just needs the same game to always get the same id
export function hashId(text: string) {
  let hash = 0xcbf29ce484222325n;
  for (const char of text) {
    hash ^= BigInt(char.codePointAt(0)!);
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }
  return hash.toString(36);
}
