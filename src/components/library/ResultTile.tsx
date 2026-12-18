import { formatResult } from "../../format";
import type { GameMeta } from "../../import/types";
import styles from "./ResultTile.module.css";

// the score the way a tournament table writes it, on a tile in the color you had
export function ResultTile({ game }: { game: GameMeta }) {
  const { you, result } = game;
  if (!you) return <span className={styles.plain}>{formatResult(result)}</span>;

  const won = result === (you === "w" ? "1-0" : "0-1");
  const [score, outcome] =
    result === "*"
      ? ["–", "Unfinished"]
      : result === "1/2-1/2"
        ? ["½", "Drew"]
        : won
          ? ["1", "Won"]
          : ["0", "Lost"];
  const label = `${outcome} as ${you === "w" ? "White" : "Black"}`;

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={styles.tile}
      data-side={you}
    >
      {score}
    </span>
  );
}
