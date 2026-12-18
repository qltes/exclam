import { useEffect, useState } from "react";
import { recentGames } from "../../db/cache";
import { parsePgn } from "../../import/pgn";
import type { GameMeta } from "../../import/types";
import { GameGrid } from "./GameGrid";

export function RecentGames() {
  const [games, setGames] = useState<GameMeta[]>([]);

  useEffect(() => {
    void recentGames(6).then((recent) => setGames(recent.map(withFinalFen)));
  }, []);

  if (games.length === 0) return null;

  return (
    <section>
      <h2 className="text-title2">Recent games</h2>
      <GameGrid games={games} />
    </section>
  );
}

// games saved before the small boards existed dont have it
function withFinalFen(game: GameMeta): GameMeta {
  if (game.finalFen) return game;
  return { ...game, finalFen: parsePgn(game.pgn).plies.at(-1)?.fenAfter };
}
