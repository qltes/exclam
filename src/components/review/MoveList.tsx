import type { Grade } from "../../analysis/grades";
import type { Ply } from "../../import/types";
import { GradeBadge } from "../board/GradeBadge";
import styles from "./MoveList.module.css";

interface MoveListProps {
  plies: Ply[];
  grades?: Record<number, Grade>;
  // index of the highlighted move, -1 for none
  current: number;
  onSelect: (index: number) => void;
}

export function MoveList({ plies, grades, current, onSelect }: MoveListProps) {
  // a pasted position can start anywhere, even with black to move
  const [, turn, , , , number] = plies[0]!.fenBefore.split(" ");
  const offset = turn === "b" ? 1 : 0;
  const rows = Math.ceil((plies.length + offset) / 2);

  function cell(index: number) {
    const ply = plies[index];
    const grade = grades?.[index];
    return (
      <td>
        {ply && (
          <button
            type="button"
            className={styles.move}
            aria-current={index === current ? "step" : undefined}
            onClick={() => onSelect(index)}
          >
            {ply.san}
            {grade && <GradeBadge grade={grade} size={16} />}
          </button>
        )}
      </td>
    );
  }

  return (
    <table className={styles.sheet}>
      <thead>
        <tr>
          <td />
          <th scope="col">White</th>
          <th scope="col">Black</th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }, (_, row) => (
          <tr key={row}>
            <th scope="row">{Number(number) + row}</th>
            {cell(row * 2 - offset)}
            {cell(row * 2 + 1 - offset)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
