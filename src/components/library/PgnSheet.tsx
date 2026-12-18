import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { saveGame } from "../../db/cache";
import { gameFromPgn } from "../../import/pgn";
import { Button } from "../ui/Button";
import { Sheet } from "../ui/Sheet";
import styles from "./PgnSheet.module.css";

interface PgnSheetProps {
  open: boolean;
  onClose: () => void;
}

export function PgnSheet({ open, onClose }: PgnSheetProps) {
  const [pgn, setPgn] = useState("");
  const [error, setError] = useState<string>();
  const navigate = useNavigate();

  async function reviewGame() {
    try {
      const game = gameFromPgn(pgn);
      await saveGame(game);
      await navigate(`/review/${game.id}`);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Paste PGN">
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          void reviewGame();
        }}
      >
        <textarea
          className={styles.pgn}
          rows={12}
          aria-label="PGN"
          aria-describedby="pgn-error"
          aria-invalid={Boolean(error)}
          spellCheck={false}
          autoFocus
          value={pgn}
          onChange={(e) => {
            setPgn(e.target.value);
            setError(undefined);
          }}
        />
        <p id="pgn-error" role="alert" className={styles.error}>
          {error}
        </p>
        <Button type="submit">Review game</Button>
      </form>
    </Sheet>
  );
}
