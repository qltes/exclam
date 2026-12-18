import type { ReactNode } from "react";
import { type Grade, GRADE_LABELS } from "../../analysis/grades";
import styles from "./GradeBadge.module.css";

const bang = (
  <>
    <path d="M9.6 5.4a2.4 2.4 0 0 1 4.8 0l-.7 7.5a1.7 1.7 0 0 1-3.4 0z" />
    <circle cx="12" cy="18.6" r="2.3" />
  </>
);

const question = (
  <>
    <path
      className={styles.stroke}
      d="M8 8.2a4.1 4.1 0 1 1 5.9 3.7c-1.2.6-1.9 1.2-1.9 2.4"
    />
    <circle cx="12" cy="19.2" r="2.2" />
  </>
);

// drawn instead of typed so they look the same on every os, fonts disagree a lot on !! and ?!
const GLYPHS: Record<Grade, ReactNode> = {
  brilliant: (
    <>
      <g transform="translate(-4 0)">{bang}</g>
      <g transform="translate(4 0)">{bang}</g>
    </>
  ),
  great: bang,
  best: (
    <path d="m12 2.6 2.9 6 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" />
  ),
  excellent: (
    <path
      className={styles.stroke}
      d="m2.5 12.8 4 4 8-9.6M12.6 16l.8.8 8-9.6"
    />
  ),
  good: <path className={styles.stroke} d="m5 12.8 4.6 4.6L19 7" />,
  book: (
    <path d="M11 6.6C8.8 5 6 4.5 2.5 4.8v12.7c3.5-.3 6.3.2 8.5 1.8zM13 6.6C15.2 5 18 4.5 21.5 4.8v12.7c-3.5-.3-6.3.2-8.5 1.8z" />
  ),
  inaccuracy: (
    <>
      <g transform="translate(-4.2 0)">{question}</g>
      <g transform="translate(6.2 0)">{bang}</g>
    </>
  ),
  mistake: question,
  miss: (
    <>
      <path
        className={styles.stroke}
        d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21"
      />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  blunder: (
    <>
      <g transform="translate(-5.4 0)">{question}</g>
      <g transform="translate(5.4 0)">{question}</g>
    </>
  ),
  forced: (
    <path className={styles.stroke} d="M4 12h15M13 5.5l6.5 6.5-6.5 6.5" />
  ),
};

interface GradeBadgeProps {
  grade: Grade;
  size?: number | string;
  // for putting it on top of its own color
  inverted?: boolean;
}

export function GradeBadge({ grade, size = 20, inverted }: GradeBadgeProps) {
  const color = `var(--grade-${grade})`;
  const glyph = `var(--grade-${grade}-glyph)`;
  return (
    <span
      role="img"
      aria-label={GRADE_LABELS[grade]}
      className={styles.badge}
      style={{
        width: size,
        "--fill": inverted ? glyph : color,
        "--glyph": inverted ? color : glyph,
      }}
    >
      <svg viewBox="0 0 24 24" className={styles.glyph}>
        {GLYPHS[grade]}
      </svg>
    </span>
  );
}
