import { Link } from "react-router-dom";
import type { Accuracy } from "../../analysis/accuracy";
import { saveGame } from "../../db/cache";
import { formatAge, TIME_CLASS_LABELS } from "../../format";
import { canReview, type GameMeta } from "../../import/types";
import { MiniBoard } from "../board/MiniBoard";
import styles from "./GameCard.module.css";
import { ResultTile } from "./ResultTile";

interface GameCardProps {
  game: GameMeta;
  // only there once the game has been reviewed
  accuracy?: Accuracy;
}

export function GameCard({ game, accuracy }: GameCardProps) {
  const { white, black, you, timeClass, endedAt, moveCount } = game;
  const opponent = you === "w" ? black : white;
  const facts = [
    `${moveCount} ${moveCount === 1 ? "move" : "moves"}`,
    timeClass && TIME_CLASS_LABELS[timeClass],
  ].filter(Boolean);

  const content = (
    <>
      <MiniBoard fen={game.finalFen} orientation={you} />
      <div className={styles.main}>
        <div className={styles.heading}>
          <ResultTile game={game} />
          <p className={styles.title}>
            <span className={styles.name}>
              {you ? opponent.name : `${white.name} vs ${black.name}`}
            </span>
            {you && opponent.rating && (
              <span className={styles.rating}>{opponent.rating}</span>
            )}
          </p>
        </div>
        <p className={styles.opening}>
          {canReview(game) ? game.openingName : "Variant not supported"}
        </p>
        <div className={styles.facts}>
          <span>{facts.join(", ")}</span>
          {endedAt && (
            <time dateTime={new Date(endedAt).toISOString()}>
              {formatAge(endedAt)}
            </time>
          )}
          {accuracy && you && (
            <span className={styles.accuracy} title="Your accuracy">
              {accuracy[you].toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </>
  );

  if (!canReview(game)) {
    return <div className={styles.unsupported}>{content}</div>;
  }

  // the review page reads the game back from storage, so save it on the way out.
  // middle click opens a new tab and only fires auxclick
  const save = () => void saveGame(game);
  return (
    <Link
      to={`/review/${game.id}`}
      className={styles.card}
      onClick={save}
      onAuxClick={save}
    >
      {content}
    </Link>
  );
}
