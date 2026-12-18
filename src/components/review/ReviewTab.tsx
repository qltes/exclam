import { gameAccuracy } from "../../analysis/accuracy";
import { useGameStore } from "../../store/gameStore";
import { GradeTable } from "./GradeTable";
import { KeyMoments } from "./KeyMoments";
import { MoveMix } from "./MoveMix";
import styles from "./ReviewTab.module.css";

export function ReviewTab() {
  const { game, opening, analysis, plies, reviews } = useGameStore();
  // its an average, so halfway through the game it would just be wrong
  const accuracy =
    analysis === "done" ? gameAccuracy(plies, reviews) : undefined;
  const openingName = opening?.name ?? game?.openingName;

  return (
    <div className={styles.scroll}>
      {openingName && <p className={styles.opening}>{openingName}</p>}

      <h2 className={styles.heading}>Accuracy</h2>
      <dl className={styles.accuracy}>
        {(["w", "b"] as const).map((color) => (
          <div key={color} className={styles.player} data-side={color}>
            <dt className={styles.name}>
              {color === "w" ? game?.white.name : game?.black.name}
            </dt>
            <dd className={styles.number}>
              {accuracy ? accuracy[color].toFixed(1) : "–"}
              <MoveMix plies={plies} reviews={reviews} color={color} />
            </dd>
          </div>
        ))}
      </dl>

      <div className={styles.columns}>
        <div>
          <KeyMoments />
        </div>
        <GradeTable />
      </div>
    </div>
  );
}
