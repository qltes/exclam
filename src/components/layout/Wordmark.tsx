import { GradeBadge } from "../board/GradeBadge";
import styles from "./Wordmark.module.css";

// the badge hangs off the corner of the word the same way it does on a board square
export function Wordmark() {
  return (
    <span className={styles.wordmark}>
      exclam
      <span className={styles.badge} aria-hidden>
        <GradeBadge grade="brilliant" size="0.68em" />
      </span>
    </span>
  );
}
