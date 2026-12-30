import { useState } from "react";
import { Link } from "react-router-dom";
import { reviewMoves } from "../../analysis/classify";
import { DEPTH_PRESETS } from "../../analysis/config";
import { saveEvals, saveGame } from "../../db/cache";
import savedEvals from "../../dev/operaEvals.json";
import { OPERA_GAME, OPERA_GAME_BOOK_PLIES } from "../../dev/sampleGames";
import type { PositionEval } from "../../engine/uci";
import { gameFromPgn, parsePgn } from "../../import/pgn";
import { Board } from "../board/Board";
import { EvalBar } from "../board/EvalBar";
import { EvalGraph } from "./EvalGraph";
import { MoveBanner } from "./MoveBanner";
import { MoveList } from "./MoveList";
import styles from "./SampleReview.module.css";

const AFTER_QUEEN_SACRIFICE = 31;

// the scores are from a real depth 16 analysis, saved so the home page doesnt have to
// start the engine. the grades get worked out from them like for any other game
function reviewOpera() {
  const game = gameFromPgn(OPERA_GAME);
  const { plies } = parsePgn(OPERA_GAME);
  const evals = savedEvals.map((position, i) => ({
    ...position,
    fen: i === 0 ? plies[0]!.fenBefore : plies[i - 1]!.fenAfter,
  })) as PositionEval[];
  const reviews = reviewMoves(plies, evals, OPERA_GAME_BOOK_PLIES);
  return { game, plies, evals, reviews };
}

// done the first time it shows instead of when the app loads. grading it takes a while
// on a cold start, and a review or library opened from a link shouldnt wait for it
let opera: ReturnType<typeof reviewOpera> | undefined;

export function SampleReview() {
  const { game, plies, evals, reviews } = (opera ??= reviewOpera());
  const [currentPly, setCurrentPly] = useState(AFTER_QUEEN_SACRIFICE);
  const ply = plies[currentPly - 1];
  const sample = { plies, evals, reviews, currentPly };

  return (
    <figure className={styles.sample}>
      <MoveBanner {...sample} />
      <div className={styles.game}>
        <EvalBar position={evals[currentPly]} orientation="w" />
        <Board
          fen={ply?.fenAfter ?? plies[0]!.fenBefore}
          label={ply ? `Position after ${ply.san}` : "Starting position"}
          lastMove={
            ply && {
              from: ply.from,
              to: ply.to,
              grade: reviews[currentPly - 1]!.grade,
            }
          }
        />
        <MoveList
          plies={plies}
          grades={Object.fromEntries(
            reviews
              .map(({ grade }, i) => [i, grade] as const)
              .filter(([, grade]) => !["best", "book"].includes(grade)),
          )}
          current={currentPly - 1}
          onSelect={(index) => setCurrentPly(index + 1)}
        />
      </div>
      <EvalGraph {...sample} onSelect={setCurrentPly} />
      <figcaption className={styles.caption}>
        Paul Morphy vs Duke Karl and Count Isouard, Paris 1858.{" "}
        <Link
          to={`/review/${game.id}`}
          className={styles.link}
          onClick={() => {
            void saveGame(game);
            void saveEvals(game.id, DEPTH_PRESETS.standard.depth, evals);
          }}
        >
          Open the full review
        </Link>
      </figcaption>
    </figure>
  );
}
