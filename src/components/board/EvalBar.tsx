import type { Color } from "chess.js";
import { whiteWinPct } from "../../analysis/winPercent";
import type { PositionEval } from "../../engine/uci";
import { formatEval } from "../../format";
import styles from "./EvalBar.module.css";

interface EvalBarProps {
  // missing until the engine gets to it
  position?: PositionEval;
  orientation: Color;
}

export function EvalBar({ position, orientation }: EvalBarProps) {
  const white = position ? whiteWinPct(position) : 50;
  const label = position && formatEval(position);

  return (
    <div
      role="img"
      aria-label={label ? `Evaluation ${label}` : "Not analyzed yet"}
      title={position?.depth ? `Stockfish, depth ${position.depth}` : undefined}
      className={styles.bar}
      data-bottom={orientation}
      style={{ "--white": `${white}%` }}
    >
      <div className={styles.white} />
      {label && (
        <span
          className={styles.label}
          data-leader={white >= 50 ? "w" : "b"}
          aria-hidden
        >
          {label}
        </span>
      )}
    </div>
  );
}
