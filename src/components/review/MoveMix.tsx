import type { Color } from "chess.js";
import type { MoveReview } from "../../analysis/classify";
import { GRADES } from "../../analysis/grades";
import type { Ply } from "../../import/types";
import styles from "./MoveMix.module.css";

interface MoveMixProps {
  plies: Ply[];
  reviews: MoveReview[];
  color: Color;
}

// one players moves as a single bar, best grades on the left and worst on the right.
// hidden from screen readers because the grade table has the same numbers as text
export function MoveMix({ plies, reviews, color }: MoveMixProps) {
  return (
    <div className={styles.mix} aria-hidden>
      {GRADES.map((grade) => {
        const count = reviews.filter(
          (review, i) => review.grade === grade && plies[i]!.color === color,
        ).length;
        if (count === 0) return null;
        return (
          <span
            key={grade}
            style={{ flexGrow: count, background: `var(--grade-${grade})` }}
          />
        );
      })}
    </div>
  );
}
