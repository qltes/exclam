import { Chess, type Color } from "chess.js";
import type { CSSProperties } from "react";
import { Chessboard, defaultArrowOptions } from "react-chessboard";
import type { Grade } from "../../analysis/grades";
import styles from "./Board.module.css";
import { GradeBadge } from "./GradeBadge";

const FILE_LETTER = {
  position: "absolute",
  right: "4%",
  bottom: "2%",
  font: "var(--text-caption)",
} as const;

const RANK_NUMBER = {
  position: "absolute",
  left: "4%",
  top: "3%",
  font: "var(--text-caption)",
} as const;

interface BoardProps {
  fen: string;
  label: string;
  orientation?: Color;
  lastMove?: { uci: string; grade?: Grade };
  // draws an arrow for a better move
  bestMove?: string;
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function Board({
  fen,
  label,
  orientation = "w",
  lastMove,
  bestMove,
}: BoardProps) {
  const from = lastMove?.uci.slice(0, 2);
  const to = lastMove?.uci.slice(2, 4);
  const check = checkedKing(fen);
  const squareStyles: Record<string, CSSProperties> = {};
  if (from) squareStyles[from] = { background: "var(--from)" };
  if (to) squareStyles[to] = { background: "var(--to)" };
  if (check) squareStyles[check] = { background: "var(--check)" };

  const highlight = lastMove?.grade
    ? `var(--grade-${lastMove.grade})`
    : "var(--side-black)";

  return (
    <div
      data-board="slate"
      data-graded={lastMove?.grade && true}
      role="img"
      aria-label={label}
      className={styles.board}
      style={{ "--highlight": highlight }}
    >
      {/* the library makes every piece a focusable button with no name, even with dragging off.
          TODO only do this when the board isnt playable, retry mode needs the pieces (phase 4) */}
      <div inert>
        <Chessboard
          options={{
            position: fen,
            boardOrientation: orientation === "w" ? "white" : "black",
            allowDragging: false,
            allowDrawingArrows: false,
            animationDurationInMs: reducedMotion.matches ? 0 : 180,
            lightSquareStyle: { background: "var(--board-light)" },
            darkSquareStyle: { background: "var(--board-dark)" },
            lightSquareNotationStyle: { color: "var(--board-on-light)" },
            darkSquareNotationStyle: { color: "var(--board-on-dark)" },
            alphaNotationStyle: FILE_LETTER,
            numericNotationStyle: RANK_NUMBER,
            squareStyles,
            arrows: bestMove
              ? [
                  {
                    startSquare: bestMove.slice(0, 2),
                    endSquare: bestMove.slice(2, 4),
                    color: "var(--grade-best)",
                  },
                ]
              : [],
            arrowOptions: { ...defaultArrowOptions, opacity: 0.85 },
          }}
        />
      </div>
      {to && lastMove?.grade && (
        <div
          key={fen}
          className={styles.badge}
          style={badgePosition(to, orientation)}
        >
          <GradeBadge grade={lastMove.grade} size="100%" />
        </div>
      )}
    </div>
  );
}

// centers the badge on the top right corner area of the square, 85% across and 15% down.
// it sits above the board because the library clips anything that pokes out of the edge squares
function badgePosition(square: string, orientation: Color) {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = Number(square[1]) - 1;
  const [column, row] =
    orientation === "w" ? [file, 7 - rank] : [7 - file, rank];
  return {
    left: `${((column + 0.85) / 8) * 100}%`,
    top: `${((row + 0.15) / 8) * 100}%`,
  };
}

function checkedKing(fen: string) {
  const chess = new Chess(fen);
  if (!chess.inCheck()) return undefined;
  return chess.findPiece({ type: "k", color: chess.turn() })[0];
}
