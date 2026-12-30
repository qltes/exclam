import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { explainMate } from "../analysis/checkmate";
import { GRADE_LABELS, hasBetterMove } from "../analysis/grades";
import { Board } from "../components/board/Board";
import { BoardControls } from "../components/board/BoardControls";
import { EvalBar } from "../components/board/EvalBar";
import { PlayerStrip } from "../components/board/PlayerStrip";
import { Inspector } from "../components/review/Inspector";
import { playUci } from "../engine/uci";
import { formatMove } from "../format";
import { currentFen, useGameStore } from "../store/gameStore";
import styles from "./ReviewPage.module.css";
import { usePageTitle } from "./usePageTitle";

export function ReviewPage() {
  const { gameId = "" } = useParams();
  const {
    game,
    plies,
    evals,
    reviews,
    currentPly,
    orientation,
    showingBest,
    showingWhy,
    whyPiece,
    error,
    load,
  } = useGameStore();
  const fen = useGameStore(currentFen);

  useEffect(() => {
    void load(gameId);
  }, [gameId, load]);

  const names = game && `${game.white.name} vs ${game.black.name}`;
  usePageTitle(game?.id === gameId ? names : "Review");

  if (error) {
    return (
      <div className={styles.missing}>
        <p role="alert">{error}</p>
        <Link to="/" className={styles.link}>
          Find another game
        </Link>
      </div>
    );
  }
  // only for a moment while its read from storage, so no loading state
  if (!fen || game?.id !== gameId) return null;

  const played = plies[currentPly - 1];
  const grade = reviews[currentPly - 1]?.grade;
  // the engines move is the first one of its best line for the position before
  const best = evals[currentPly - 1]?.lines[0]?.pv[0];
  const preview =
    showingBest && played && best ? playUci(played.fenBefore, best) : undefined;

  let position = played ? formatMove(played) : "Starting position";
  if (grade) position += `, ${GRADE_LABELS[grade]}`;
  if (preview) position = `Best was ${preview.san}`;

  return (
    <div className={styles.page}>
      <h1 className="visually-hidden">{names}</h1>
      <p className="visually-hidden" aria-live="polite">
        {position}
      </p>
      <div className={styles.board}>
        <PlayerStrip color={orientation === "w" ? "b" : "w"} />
        <div className={styles.bar}>
          <EvalBar position={evals[currentPly]} orientation={orientation} />
        </div>
        <Board
          fen={preview?.after ?? fen}
          label={`Board: ${position}`}
          orientation={orientation}
          lastMove={
            preview
              ? { from: preview.from, to: preview.to, grade: "best" }
              : played && { from: played.from, to: played.to, grade }
          }
          bestMove={
            !preview && grade && hasBetterMove(grade) ? best : undefined
          }
          mate={showingWhy ? explainMate(fen) : undefined}
          matePiece={whyPiece}
        />
        <PlayerStrip color={orientation} />
        <BoardControls />
      </div>
      <div className={styles.moves}>
        <Inspector />
      </div>
    </div>
  );
}
