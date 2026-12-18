import type { Color } from "chess.js";
import { defaultPieces } from "react-chessboard";
import styles from "./MiniBoard.module.css";

// the real board is hundreds of elements, way too much for a long list of them. this is one
// svg with the pieces drawn once in PieceSprite and only pointed at from here

const DARK_SQUARES = Array.from({ length: 64 }, (_, i) => [i % 8, i >> 3])
  .filter(([x, y]) => (x! + y!) % 2 === 1)
  .map(([x, y]) => `M${x} ${y}h1v1h-1z`)
  .join("");

interface MiniBoardProps {
  fen?: string;
  orientation?: Color;
}

export function MiniBoard({ fen = "", orientation = "w" }: MiniBoardProps) {
  return (
    <svg
      viewBox="0 0 8 8"
      data-board="slate"
      className={styles.board}
      aria-hidden
    >
      <path d={DARK_SQUARES} className={styles.dark} />
      {readPieces(fen).map(({ piece, x, y }) => (
        <use
          key={`${x}${y}`}
          href={`#piece-${piece}`}
          x={orientation === "w" ? x : 7 - x}
          y={orientation === "w" ? y : 7 - y}
          width="1"
          height="1"
        />
      ))}
    </svg>
  );
}

// a fen lists the rows from the top, with numbers for how many empty squares to skip
function readPieces(fen: string) {
  const pieces: { piece: string; x: number; y: number }[] = [];
  fen
    .split(" ")[0]!
    .split("/")
    .forEach((row, y) => {
      let x = 0;
      for (const char of row) {
        if (/\d/.test(char)) {
          x += Number(char);
          continue;
        }
        const side = char === char.toLowerCase() ? "b" : "w";
        pieces.push({ piece: side + char.toUpperCase(), x, y });
        x++;
      }
    });
  return pieces;
}

// has to be on the page once for the mini boards to have anything to point at
export function PieceSprite() {
  return (
    <svg className={styles.sprite} aria-hidden>
      {Object.entries(defaultPieces).map(([piece, Piece]) => (
        <symbol key={piece} id={`piece-${piece}`} viewBox="0 0 45 45">
          <Piece />
        </symbol>
      ))}
    </svg>
  );
}
