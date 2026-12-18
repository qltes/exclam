import { explainMove } from "../../analysis/explain";
import { keyMoments } from "../../analysis/keyMoments";
import { formatMove } from "../../format";
import { useGameStore } from "../../store/gameStore";
import { GradeBadge } from "../board/GradeBadge";
import styles from "./KeyMoments.module.css";

export function KeyMoments() {
  const { plies, evals, reviews, analysis, currentPly, goTo } = useGameStore();
  const moments = keyMoments(reviews);

  if (moments.length === 0) {
    // while its still running there might be some coming
    if (analysis !== "done") return null;
    return <p className={styles.none}>No big turning points, a clean game.</p>;
  }

  return (
    <>
      <h2 className={styles.heading}>Key moments</h2>
      <ul className={styles.list}>
        {moments.map((i) => {
          const ply = plies[i]!;
          const { grade } = reviews[i]!;
          return (
            <li key={i}>
              <button
                type="button"
                className={styles.moment}
                aria-current={currentPly === i + 1 ? "step" : undefined}
                onClick={() => goTo(i + 1)}
              >
                <GradeBadge grade={grade} />
                <span>
                  <strong className={styles.move}>{formatMove(ply)}</strong>
                  <span className={styles.reason}>
                    {explainMove(ply, grade, evals[i]!, evals[i + 1]!)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
