import {
  coverText,
  explainMate,
  listSquares,
  whyCheckStands,
} from "../../analysis/checkmate";
import { currentFen, useGameStore } from "../../store/gameStore";
import styles from "./WhyMate.module.css";

export function WhyMate() {
  const { whyPiece, pickWhyPiece } = useGameStore();
  const fen = useGameStore(currentFen);
  const mate = fen && explainMate(fen);
  if (!mate) return null;

  return (
    <div className={styles.why}>
      <p className={styles.reason}>{whyCheckStands(mate)}</p>
      <ul className={styles.list}>
        {mate.pieces.map((piece) => (
          <li key={piece.square}>
            <button
              type="button"
              className={styles.piece}
              aria-pressed={whyPiece === piece.square}
              onClick={() => pickWhyPiece(piece.square)}
            >
              {coverText(piece)}
            </button>
          </li>
        ))}
      </ul>
      {mate.blocked.length > 0 && (
        <p className={styles.blocked}>
          The king’s own pieces block {listSquares(mate.blocked)}.
        </p>
      )}
    </div>
  );
}
