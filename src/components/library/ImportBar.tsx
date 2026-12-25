import { useState, useTransition } from "react";
import { useNavigate } from "react-router-dom";
import { saveGame } from "../../db/cache";
import { fetchLichessGame, lichessGameId } from "../../import/lichess";
import { ImportError } from "../../import/request";
import type { Site, Source } from "../../import/types";
import { useLibraryStore } from "../../store/libraryStore";
import { useSettingsStore } from "../../store/settingsStore";
import { Button } from "../ui/Button";
import { SegmentedControl } from "../ui/SegmentedControl";
import { TextField } from "../ui/TextField";
import styles from "./ImportBar.module.css";
import { PgnSheet } from "./PgnSheet";

const SOURCES = [
  { value: "chesscom", label: "chess.com" },
  { value: "lichess", label: "lichess" },
  { value: "pgn", label: "PGN" },
] as const;

interface ImportBarProps {
  // who to fill in, the last player you looked up if its left out
  player?: { site: Site; username: string };
  // for a page that shows the error itself, then its left out under the box
  onError?: (message: string) => void;
}

export function ImportBar({ player, onError }: ImportBarProps) {
  const lastPlayer = useSettingsStore((s) => s.lastPlayer);
  const prefill = player ?? lastPlayer;
  const [source, setSource] = useState<Source>(prefill?.site ?? "chesscom");
  const [pasting, setPasting] = useState(false);

  return (
    <div className={styles.bar}>
      <SegmentedControl
        label="Import from"
        options={SOURCES}
        value={source}
        onChange={setSource}
      />
      {source === "pgn" ? (
        <>
          <p className={styles.hint}>
            Works with games copied from any chess site or app.
          </p>
          <Button className={styles.submit} onClick={() => setPasting(true)}>
            Paste PGN
          </Button>
          <PgnSheet open={pasting} onClose={() => setPasting(false)} />
        </>
      ) : (
        // the key starts over when the site changes, so the old name and error dont stick around
        <PlayerSearch
          key={source}
          site={source}
          username={prefill?.site === source ? prefill.username : ""}
          onError={onError}
        />
      )}
    </div>
  );
}

interface PlayerSearchProps {
  site: Site;
  username: string;
  onError?: (message: string) => void;
}

function PlayerSearch({ site, username, onError }: PlayerSearchProps) {
  const rememberPlayer = useSettingsStore((s) => s.rememberPlayer);
  const openLibrary = useLibraryStore((s) => s.open);
  const [error, setError] = useState<string>();
  const [searching, startSearch] = useTransition();
  const navigate = useNavigate();

  async function search(query: string) {
    if (!query) return;
    setError(undefined);
    try {
      const lichessId = lichessGameId(query);
      if (lichessId) {
        const game = await fetchLichessGame(lichessId);
        await saveGame(game);
        await navigate(`/review/${game.id}`);
        return;
      }
      if (/chess\.com\//.test(query)) {
        throw new ImportError(
          "chess.com doesn’t share single games. Enter a username instead.",
        );
      }
      await openLibrary(site, query);
      rememberPlayer(site, query);
      await navigate(`/u/${site}/${encodeURIComponent(query)}`);
    } catch (e) {
      const { message } = e as Error;
      setError(message);
      onError?.(message);
    }
  }

  return (
    <form
      className={styles.search}
      onSubmit={(e) => {
        e.preventDefault();
        const query = new FormData(e.currentTarget).get("query");
        startSearch(() => search(String(query).trim()));
      }}
    >
      <TextField
        label={
          site === "chesscom"
            ? "chess.com username"
            : "lichess username or game link"
        }
        name="query"
        defaultValue={username}
        required
        // disabling it instead would lose the focus
        readOnly={searching}
        autoFocus
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={Boolean(error)}
        aria-describedby="search-error"
      />
      <Button type="submit" className={styles.submit} disabled={searching}>
        {searching ? "Finding…" : "Find games"}
      </Button>
      <p id="search-error" role="alert" className={styles.error}>
        {!onError && error}
      </p>
    </form>
  );
}
