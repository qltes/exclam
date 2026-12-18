import { useGameStore } from "../../store/gameStore";
import { Button } from "../ui/Button";
import styles from "./AnalysisStatus.module.css";

// says nothing once its done, the results speak for themselves
export function AnalysisStatus() {
  const { analysis, evals, plies, analyze, pauseAnalysis } = useGameStore();

  // evals includes the starting position, so its length is the ply being worked on
  const move = Math.ceil(Math.min(evals.length, plies.length) / 2);
  const moves = Math.ceil(plies.length / 2);

  switch (analysis) {
    case "running":
      return (
        <div className={styles.status}>
          <div
            role="progressbar"
            aria-label="Analysis"
            aria-valuemin={0}
            aria-valuemax={plies.length + 1}
            aria-valuenow={evals.length}
            className={styles.track}
          >
            <div
              className={styles.progress}
              style={{ width: `${(evals.length / (plies.length + 1)) * 100}%` }}
            />
          </div>
          <p>
            {evals.length === 0
              ? "Starting the engine…"
              : `Analyzing move ${move} of ${moves}`}
          </p>
          <Button variant="text" onClick={pauseAnalysis}>
            Pause analysis
          </Button>
        </div>
      );
    case "paused":
      return (
        <div className={styles.status}>
          <p>
            Paused at move {move} of {moves}
          </p>
          <Button variant="text" onClick={() => void analyze()}>
            Continue
          </Button>
        </div>
      );
    case "failed":
      return (
        <div className={styles.status} role="alert">
          <p>
            <strong>The analysis engine couldn’t start.</strong>
            <br />
            Exclam needs a browser with WebAssembly: Chrome, Safari, Firefox or
            Edge.
          </p>
          <Button variant="text" onClick={() => void analyze()}>
            Try again
          </Button>
        </div>
      );
    default:
      return null;
  }
}
