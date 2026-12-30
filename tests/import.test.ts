import { afterEach, describe, expect, it, vi } from "vitest";
import { openChesscom, readOpening } from "../src/import/chesscom";
import {
  fetchLichessGame,
  lichessGameId,
  openLichess,
} from "../src/import/lichess";
import type { GameMeta, LoadPage } from "../src/import/types";

type Reply = () => Response;

// answers each url with the next reply in its list, and stays on the last one
function mockFetch(routes: Record<string, Reply[]>) {
  const fetchMock = vi.fn(async (url: string) => {
    const key = Object.keys(routes).find((part) => url.includes(part));
    if (!key) throw new Error(`no reply for ${url}`);
    const replies = routes[key]!;
    return (replies.length > 1 ? replies.shift()! : replies[0]!)();
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const json =
  (body: unknown, status = 200): Reply =>
  () =>
    new Response(JSON.stringify(body), { status });

async function readPage(loadPage: LoadPage) {
  const games: GameMeta[] = [];
  const hasOlder = await loadPage((page) => games.push(...page));
  return { games, hasOlder };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("chess.com", () => {
  const game = (end_time: number, extra = {}) => ({
    url: `https://www.chess.com/game/live/${end_time}`,
    pgn: '[ECOUrl "https://www.chess.com/openings/Closed-Sicilian-Defense-3...d6-4.Bg2"]\n\n1. e4 c5 2. Nc3 *',
    time_class: "blitz",
    end_time,
    rules: "chess",
    white: { username: "Someone", rating: 1500, result: "win" },
    black: { username: "Other", rating: 1400, result: "resigned" },
    ...extra,
  });
  const archives = json({
    archives: ["https://x/2026/11", "https://x/2026/12"],
  });

  it("loads the newest month first, newest game first", async () => {
    mockFetch({
      archives: [archives],
      "2026/12": [json({ games: [game(10), game(20)] })],
      "2026/11": [json({ games: [game(5)] })],
    });
    const loadPage = await openChesscom("someone");

    const december = await readPage(loadPage);
    expect(december.games.map((g) => g.endedAt)).toEqual([20_000, 10_000]);
    expect(december.hasOlder).toBe(true);
    expect(december.games[0]).toMatchObject({
      you: "w",
      result: "1-0",
      openingName: "Closed Sicilian Defense",
      moveCount: 2,
    });
    expect((await readPage(loadPage)).hasOlder).toBe(false);
  });

  it("reads draws, your color and variants", async () => {
    const drew = { username: "x", rating: 1, result: "agreed" };
    const chess960 = game(1, {
      white: drew,
      black: { ...drew, username: "SomeOne" },
      rules: "chess960",
    });
    mockFetch({
      archives: [archives],
      "2026/12": [json({ games: [chess960] })],
    });
    const { games } = await readPage(await openChesscom("someone"));
    expect(games[0]).toMatchObject({
      you: "b",
      result: "1/2-1/2",
      variant: "chess960",
      openingName: "Chess960",
    });
  });

  it.each([
    ["Pirc-Defense", "Pirc Defense"],
    ["Closed-Sicilian-Defense-2...e6-3.g3-a6", "Closed Sicilian Defense"],
    ["French-Variation...6.Nbd2-Be7", "French Variation"],
    ["Modern-Defense-with-1-e4", "Modern Defense"],
  ])("cuts the moves off %s", (slug, name) => {
    const url = `https://www.chess.com/openings/${slug}`;
    expect(readOpening(`[ECOUrl "${url}"]`)).toBe(name);
  });

  it("says when the player doesnt exist", async () => {
    mockFetch({ archives: [json({}, 404)] });
    await expect(openChesscom("nobody")).rejects.toThrow(
      "No chess.com player named “nobody”.",
    );
  });

  it("waits and retries once when rate limited", async () => {
    vi.useFakeTimers();
    const fetchMock = mockFetch({ archives: [json({}, 429), archives] });
    const opened = openChesscom("someone");
    await vi.runAllTimersAsync();
    await expect(opened).resolves.toBeTypeOf("function");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("gives up with a message when its still limited", async () => {
    vi.useFakeTimers();
    mockFetch({ archives: [json({}, 429)] });
    const opened = expect(openChesscom("someone")).rejects.toThrow(
      "chess.com is limiting requests",
    );
    await vi.runAllTimersAsync();
    await opened;
  });

  it("can retry a month that failed", async () => {
    mockFetch({
      archives: [archives],
      "2026/12": [json({}, 500), json({ games: [game(10)] })],
    });
    const loadPage = await openChesscom("someone");
    await expect(readPage(loadPage)).rejects.toThrow("(500)");
    expect((await readPage(loadPage)).games).toHaveLength(1);
  });
});

describe("lichess", () => {
  const game = (id: string, extra = {}) => ({
    id,
    variant: "standard",
    speed: "ultraBullet",
    status: "mate",
    createdAt: 1000,
    lastMoveAt: 2000,
    players: {
      white: { user: { name: "Other", id: "other" }, rating: 1400 },
      black: { user: { name: "SomeOne", id: "someone" }, rating: 1500 },
    },
    winner: "black",
    pgn: "\n\n1. f3 e5 2. g4 Qh4# 0-1",
    ...extra,
  });

  // cut into 50 byte chunks, so games get split in the middle
  const stream = (games: object[], fail = false) => {
    const bytes = new TextEncoder().encode(
      games.map((g) => JSON.stringify(g) + "\n").join(""),
    );
    let sent = 0;
    return new ReadableStream({
      pull(controller) {
        if (sent < bytes.length) {
          controller.enqueue(bytes.slice(sent, (sent += 50)));
        } else if (fail) {
          controller.error(new Error("connection dropped"));
        } else {
          controller.close();
        }
      },
    });
  };

  it("reads games even when a chunk ends in the middle of one", async () => {
    const games = [game("aaaaaaaa"), game("bbbbbbbb", { winner: undefined })];
    mockFetch({ "games/user": [() => new Response(stream(games))] });

    const page = await readPage(await openLichess("SomeOne"));
    expect(page.games.map((g) => g.result)).toEqual(["0-1", "1/2-1/2"]);
    expect(page.games[0]).toMatchObject({ you: "b", timeClass: "bullet" });
    expect(page.hasOlder).toBe(false);
  });

  it("picks up after the last game it got when the connection drops", async () => {
    const fetchMock = mockFetch({
      "games/user": [
        () => new Response(stream([game("aaaaaaaa")], true)),
        () => new Response(stream([game("bbbbbbbb")])),
      ],
    });
    const loadPage = await openLichess("someone");
    await expect(readPage(loadPage)).rejects.toThrow("Lost the connection");
    expect((await readPage(loadPage)).games).toHaveLength(1);
    expect(fetchMock.mock.calls[1]![0]).toContain("until=999");
  });

  it("tells a missing player apart from lichess refusing", async () => {
    mockFetch({ "games/user": [json({}, 404)], "api/user": [json({}, 404)] });
    await expect(openLichess("nobody")).rejects.toThrow("No lichess player");

    mockFetch({ "games/user": [json({}, 404)], "api/user": [json({})] });
    await expect(openLichess("someone")).rejects.toThrow(
      "wouldn’t share this player’s games",
    );
  });

  it("opens links to 960 games but not the other variants", async () => {
    mockFetch({
      "game/export": [
        json(game("aaaaaaaa", { variant: "chess960" })),
        json(game("bbbbbbbb", { variant: "atomic" })),
      ],
    });
    expect(await fetchLichessGame("aaaaaaaa")).toMatchObject({
      variant: "chess960",
      openingName: "Chess960",
    });
    await expect(fetchLichessGame("bbbbbbbb")).rejects.toThrow(
      "only reviews standard chess and Chess960",
    );
  });

  it.each([
    ["https://lichess.org/q7ZvsdUF", "q7ZvsdUF"],
    ["lichess.org/q7ZvsdUF/black#12", "q7ZvsdUF"],
    ["https://lichess.org/q7ZvsdUFabcd", "q7ZvsdUF"],
    ["https://lichess.org/@/thibault", undefined],
    ["https://lichess.org/forum", undefined],
    ["thibault", undefined],
  ])("finds the game id in %s", (text, id) => {
    expect(lichessGameId(text)).toBe(id);
  });
});
