import type { MoveReview } from "../../analysis/classify";
import { explainMove } from "../../analysis/explain";
import { GRADE_VERDICTS, hasBetterMove } from "../../analysis/grades";
import type { PositionEval } from "../../engine/uci";
import { formatEval } from "../../format";
import type { Ply } from "../../import/types";
import { GradeBadge } from "../board/GradeBadge";
import { Button } from "../ui/Button";
import styles from "./MoveBanner.module.css";

interface MoveBannerProps {
  plies: Ply[];
  evals: PositionEval[];
  reviews: MoveReview[];
  currentPly: number;
  showingBest?: boolean;
  onToggleBest?: () => void;
  showingWhy?: boolean;
  onToggleWhy?: () => void;
}

// TODO retry button (phase 4)
export function MoveBanner({
  plies,
  evals,
  reviews,
  currentPly,
  showingBest,
  onToggleBest,
  showingWhy,
  onToggleWhy,
}: MoveBannerProps) {
  const index = currentPly - 1;
  const ply = plies[index];
  const review = reviews[index];

  if (!ply || !review) {
    return (
      <div className={styles.banner}>
        <div>
          <p className={styles.title}>{ply ? ply.san : "Starting position"}</p>
          <p className={styles.reason}>
            {ply ? (
              "Not analyzed yet."
            ) : (
              <>
                <span className={styles.keysHint}>
                  Step through with the arrow keys, or pick a move.
                </span>
                <span className={styles.touchHint}>
                  Use the buttons, or pick a move.
                </span>
              </>
            )}
          </p>
        </div>
      </div>
    );
  }

  const before = evals[index]!;
  const after = evals[currentPly]!;
  const { grade } = review;
  return (
    <div
      className={styles.banner}
      style={{
        "--fill": `var(--grade-${grade})`,
        "--ink": `var(--grade-${grade}-glyph)`,
      }}
    >
      <GradeBadge grade={grade} size={44} inverted />
      <div className={styles.text}>
        <p className={styles.title}>
          {ply.san} {GRADE_VERDICTS[grade]}
        </p>
        <p className={styles.reason}>
          {explainMove(ply, grade, before, after)}
        </p>
      </div>
      <div className={styles.side}>
        <p className={styles.reason}>
          {formatEval(before)} → {formatEval(after)}
        </p>
        {onToggleBest && hasBetterMove(grade) && (
          <Button
            variant="text"
            className={styles.toggle}
            aria-pressed={showingBest}
            onClick={onToggleBest}
          >
            {showingBest ? "Show played" : "Show best"}
          </Button>
        )}
        {onToggleWhy && after.lines[0]!.mate === 0 && (
          <Button
            variant="text"
            className={styles.toggle}
            aria-expanded={showingWhy}
            onClick={onToggleWhy}
          >
            {showingWhy ? "Hide why" : "Show why"}
          </Button>
        )}
      </div>
    </div>
  );
}
