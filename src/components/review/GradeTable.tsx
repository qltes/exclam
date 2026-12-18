import type { Color } from "chess.js";
import { type Grade, GRADE_LABELS, GRADES } from "../../analysis/grades";
import { useGameStore } from "../../store/gameStore";
import { GradeBadge } from "../board/GradeBadge";
import styles from "./GradeTable.module.css";

// forced moves say nothing about how anyone played
const LISTED = GRADES.filter((grade) => grade !== "forced");

export function GradeTable() {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">Moves</th>
          <th scope="col">White</th>
          <th scope="col">Black</th>
        </tr>
      </thead>
      <tbody>
        {LISTED.map((grade) => (
          <tr key={grade}>
            <th scope="row">
              <span className={styles.grade}>
                <span className={styles.badge} aria-hidden>
                  <GradeBadge grade={grade} />
                </span>
                {GRADE_LABELS[grade]}
              </span>
            </th>
            <Count grade={grade} color="w" />
            <Count grade={grade} color="b" />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Count({ grade, color }: { grade: Grade; color: Color }) {
  const { plies, reviews, currentPly, goTo } = useGameStore();
  const matches = reviews.flatMap((review, i) =>
    review.grade === grade && plies[i]!.color === color ? [i + 1] : [],
  );

  if (matches.length === 0) return <td className={styles.zero}>0</td>;

  // clicking again goes to the next one, and from the last back to the first
  const next = matches.find((ply) => ply > currentPly) ?? matches[0]!;
  const side = color === "w" ? "White" : "Black";
  return (
    <td>
      <button
        type="button"
        className={styles.count}
        aria-label={`${matches.length} ${GRADE_LABELS[grade]} by ${side}, go to the next one`}
        onClick={() => goTo(next)}
      >
        {matches.length}
      </button>
    </td>
  );
}
