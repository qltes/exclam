import { type PointerEvent, useState } from "react";
import { keyMoments } from "../../analysis/keyMoments";
import { whiteWinPct } from "../../analysis/winPercent";
import type { MoveReview } from "../../analysis/classify";
import type { PositionEval } from "../../engine/uci";
import { formatEval, formatMove } from "../../format";
import type { Ply } from "../../import/types";
import styles from "./EvalGraph.module.css";

interface EvalGraphProps {
  plies: Ply[];
  evals: PositionEval[];
  reviews: MoveReview[];
  currentPly: number;
  onSelect: (ply: number) => void;
}

export function EvalGraph({
  plies,
  evals,
  reviews,
  currentPly,
  onSelect,
}: EvalGraphProps) {
  const [hovered, setHovered] = useState<number>();

  // the svg is a 100 by 100 box that gets stretched to whatever size it has.
  // x only depends on the length of the game, so nothing moves as more comes in
  const toX = (ply: number) => (ply / plies.length) * 100;
  const end = toX(evals.length - 1);
  const curve = evals
    .map((position, ply) => `${toX(ply)},${100 - whiteWinPct(position)}`)
    .join(" ");

  function plyAt(e: PointerEvent<HTMLDivElement>) {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const ply = Math.round(((e.clientX - left) / width) * plies.length);
    return Math.min(Math.max(ply, 0), plies.length);
  }

  return (
    <div
      className={styles.graph}
      onPointerDown={(e) => {
        // keeps the drag going when the pointer leaves the graph
        e.currentTarget.setPointerCapture(e.pointerId);
        onSelect(plyAt(e));
      }}
      onPointerMove={(e) => {
        const ply = plyAt(e);
        setHovered(ply);
        if (e.buttons) onSelect(ply);
      }}
      onPointerLeave={() => setHovered(undefined)}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label="White’s winning chances through the game"
      >
        {evals.length > 1 && (
          <>
            <rect width={end} height="100" className={styles.black} />
            <polygon
              points={`0,100 ${curve} ${end},100`}
              className={styles.white}
            />
          </>
        )}
        <line x2="100" y1="50" y2="50" className={styles.middle} />
        {hovered !== undefined && (
          <line
            x1={toX(hovered)}
            x2={toX(hovered)}
            y2="100"
            className={styles.hover}
          />
        )}
        <line
          x1={toX(currentPly)}
          x2={toX(currentPly)}
          y2="100"
          className={styles.cursor}
        />
      </svg>
      {/* not in the svg because stretching it would turn the dots into ovals */}
      {keyMoments(reviews).map((i) => (
        <span
          key={i}
          className={styles.moment}
          style={{
            "--x": `${toX(i + 1)}%`,
            "--y": `${100 - whiteWinPct(evals[i + 1]!)}%`,
            background: `var(--grade-${reviews[i]!.grade})`,
          }}
        />
      ))}
      {hovered !== undefined && (
        <div className={styles.tooltip} style={{ "--x": `${toX(hovered)}%` }}>
          {evals[hovered] && <strong>{formatEval(evals[hovered])}</strong>}
          <span>{hovered > 0 ? formatMove(plies[hovered - 1]!) : "Start"}</span>
        </div>
      )}
    </div>
  );
}
