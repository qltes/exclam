import { useEffect, useState } from "react";
import type { Accuracy } from "../../analysis/accuracy";
import { loadAccuracies } from "../../db/cache";
import type { GameMeta } from "../../import/types";
import { GameCard } from "./GameCard";
import styles from "./GameGrid.module.css";

export function GameGrid({ games }: { games: GameMeta[] }) {
  const [accuracies, setAccuracies] = useState(new Map<string, Accuracy>());

  useEffect(() => {
    void loadAccuracies().then(setAccuracies);
  }, []);

  return (
    <ul className={styles.grid}>
      {games.map((game) => (
        <li key={game.id}>
          <GameCard game={game} accuracy={accuracies.get(game.id)} />
        </li>
      ))}
    </ul>
  );
}
