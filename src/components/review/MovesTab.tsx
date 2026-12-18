import { useEffect, useRef } from "react";
import type { Grade } from "../../analysis/grades";
import { formatResult } from "../../format";
import { useGameStore } from "../../store/gameStore";
import { MoveList } from "./MoveList";
import styles from "./MovesTab.module.css";

// most moves are one of these, with a badge on all of them the interesting ones dont stand out
// TODO setting to show them anyway (phase 4)
const QUIET: Grade[] = ["best", "book"];

export function MovesTab() {
  const { game, plies, reviews, currentPly, goTo } = useGameStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  // scrollIntoView would move the whole page too, this only scrolls the list
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const move = box.querySelector("[aria-current]");
    const offset = move
      ? move.getBoundingClientRect().top - box.getBoundingClientRect().top
      : -box.scrollTop;
    box.scrollTo({ top: box.scrollTop + offset - box.clientHeight / 2 });
  }, [currentPly]);

  const grades = Object.fromEntries(
    reviews
      .map(({ grade }, i) => [i, grade] as const)
      .filter(([, grade]) => !QUIET.includes(grade)),
  );

  return (
    <div ref={scrollRef} className={styles.scroll}>
      <MoveList
        plies={plies}
        grades={grades}
        current={currentPly - 1}
        onSelect={(index) => goTo(index + 1)}
      />
      {game && game.result !== "*" && (
        <p className={styles.result}>{formatResult(game.result)}</p>
      )}
    </div>
  );
}
