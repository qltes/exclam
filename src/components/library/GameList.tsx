import { formatMonth } from "../../format";
import type { GameMeta } from "../../import/types";
import { GameGrid } from "./GameGrid";
import styles from "./GameList.module.css";

export function GameList({ games }: { games: GameMeta[] }) {
  // games are already newest first, so the months come out in order too
  const months = new Map<string, GameMeta[]>();
  for (const game of games) {
    const month = game.endedAt ? formatMonth(game.endedAt) : "Undated";
    months.set(month, [...(months.get(month) ?? []), game]);
  }

  return [...months].map(([month, monthGames]) => (
    <section key={month} className={styles.section}>
      <h2 className={styles.month}>{month}</h2>
      <GameGrid games={monthGames} />
    </section>
  ));
}
