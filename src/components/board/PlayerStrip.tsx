import type { Color, PieceSymbol } from "chess.js";
import { defaultPieces } from "react-chessboard";
import { capturesBy, materialLead } from "../../analysis/material";
import { formatClock } from "../../format";
import type { Ply } from "../../import/types";
import { currentFen, useGameStore } from "../../store/gameStore";
import styles from "./PlayerStrip.module.css";

export function PlayerStrip({ color }: { color: Color }) {
  const { game, plies, currentPly, startClockMs } = useGameStore();
  const fen = useGameStore(currentFen);
  if (!game || !fen) return null;

  const player = color === "w" ? game.white : game.black;
  const lead = materialLead(fen) * (color === "w" ? 1 : -1);
  const clock = clockAt(color, plies, currentPly) ?? startClockMs;
  const toMove = fen.split(" ")[1] === color;

  return (
    <div className={styles.strip} data-side={color}>
      <span className={styles.name}>{player.name}</span>
      {player.rating && <span className={styles.rating}>{player.rating}</span>}
      <Captures
        pieces={capturesBy(color, plies, currentPly)}
        color={color === "w" ? "b" : "w"}
      />
      {lead > 0 && <span className={styles.rating}>+{lead}</span>}
      {clock !== undefined && (
        <span className={styles.clock} data-running={toMove || undefined}>
          {formatClock(clock)}
        </span>
      )}
    </div>
  );
}

// a side keeps the clock from its own last move while the other one is thinking
function clockAt(color: Color, plies: Ply[], currentPly: number) {
  return plies.slice(0, currentPly).findLast((ply) => ply.color === color)
    ?.clockAfterMs;
}

function Captures({ pieces, color }: { pieces: PieceSymbol[]; color: Color }) {
  return (
    <span className={styles.captures} aria-hidden>
      {pieces.map((piece, i) => {
        const Piece = defaultPieces[color + piece.toUpperCase()]!;
        return (
          <span
            key={i}
            className={styles.piece}
            data-first={piece !== pieces[i - 1] || undefined}
          >
            <Piece />
          </span>
        );
      })}
    </span>
  );
}
