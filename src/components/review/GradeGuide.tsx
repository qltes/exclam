import { GRADE_LABELS, GRADE_MEANINGS, GRADES } from "../../analysis/grades";
import { GradeBadge } from "../board/GradeBadge";
import styles from "./GradeGuide.module.css";

export function GradeGuide() {
  return (
    <section>
      <h2 className="text-title2">What the marks mean</h2>
      <ul className={styles.guide}>
        {GRADES.map((grade) => (
          <li key={grade} className={styles.mark}>
            <span aria-hidden>
              <GradeBadge grade={grade} size={36} />
            </span>
            <div>
              <h3 className="text-headline">{GRADE_LABELS[grade]}</h3>
              <p className={styles.meaning}>{GRADE_MEANINGS[grade]}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
