import { useGameStore } from "../../store/gameStore";
import { SegmentedControl } from "../ui/SegmentedControl";
import { AnalysisStatus } from "./AnalysisStatus";
import { EvalGraph } from "./EvalGraph";
import styles from "./Inspector.module.css";
import { MoveBanner } from "./MoveBanner";
import { MovesTab } from "./MovesTab";
import { ReviewTab } from "./ReviewTab";

// TODO engine tab (phase 4)
const TABS = [
  { value: "review", label: "Review" },
  { value: "moves", label: "Moves" },
] as const;

export function Inspector() {
  const {
    plies,
    evals,
    reviews,
    currentPly,
    goTo,
    tab,
    setTab,
    showingBest,
    toggleBest,
  } = useGameStore();
  const game = { plies, evals, reviews, currentPly };

  if (plies.length < 2) {
    return (
      <section className={styles.inspector}>
        <p className={styles.empty}>Not enough moves to review.</p>
      </section>
    );
  }

  return (
    <section className={styles.inspector} aria-label="Review">
      <MoveBanner
        {...game}
        showingBest={showingBest}
        onToggleBest={toggleBest}
      />
      <EvalGraph {...game} onSelect={goTo} />
      <AnalysisStatus />
      <div className={styles.tabs}>
        <SegmentedControl
          label="Show"
          options={TABS}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === "review" ? <ReviewTab /> : <MovesTab />}
    </section>
  );
}
