import { Chess, type Color, type Square } from "chess.js";
import type { CSSProperties } from "react";
import { Chessboard, defaultArrowOptions } from "react-chessboard";
import type { Checkmate } from "../../analysis/checkmate";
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
  // shows why its checkmate instead of the last move, matePiece narrows it to one piece
  mate?: Checkmate;
  matePiece?: Square;
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function Board({
  fen,
  label,
  orientation = "w",
  lastMove,
  bestMove,
  mate,
  matePiece,
}: BoardProps) {
  const from = lastMove?.uci.slice(0, 2);
  const to = lastMove?.uci.slice(2, 4);
  const matePieces =
    mate?.pieces.filter(({ square }) => !matePiece || square === matePiece) ??
    [];
  const check = checkedKing(fen);
  const squareStyles: Record<string, CSSProperties> = {};
  if (mate) {
    for (const square of matePieces.flatMap(({ covers }) => covers)) {
      squareStyles[square] = { background: "var(--covered)" };
    }
    for (const square of matePiece ? [] : mate.blocked) {
      squareStyles[square] = { background: "var(--blocked)" };
    }
  } else {
    if (from) squareStyles[from] = { background: "var(--from)" };
    if (to) squareStyles[to] = { background: "var(--to)" };
  }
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
      {mate && (
        <svg viewBox="-0.5 -0.5 8 8" className={styles.lines}>
          {matePieces.flatMap(({ square, covers, givesCheck }) => {
            const [x1, y1] = squareCorner(square, orientation);
            return [...covers, ...(givesCheck ? [mate.king] : [])].map(
              (target) => {
                const [x2, y2] = squareCorner(target, orientation);
                return (
                  <g key={square + target}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} />
                    <circle cx={x2} cy={y2} r={0.09} />
                  </g>
                );
              },
            );
          })}
        </svg>
      )}
      {!mate && to && lastMove?.grade && (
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
  const [column, row] = squareCorner(square, orientation);
  return {
    left: `${((column + 0.85) / 8) * 100}%`,
    top: `${((row + 0.15) / 8) * 100}%`,
  };
}

// top left corner of a square, counted in squares from the top left of the board
function squareCorner(square: string, orientation: Color) {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = Number(square[1]) - 1;
  return orientation === "w"
    ? ([file, 7 - rank] as const)
    : ([7 - file, rank] as const);
}

function checkedKing(fen: string) {
  const chess = new Chess(fen);
  if (!chess.inCheck()) return undefined;
  return chess.findPiece({ type: "k", color: chess.turn() })[0];
}
