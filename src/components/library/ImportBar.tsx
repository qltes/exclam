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

export function ImportBar() {
  const lastPlayer = useSettingsStore((s) => s.lastPlayer);
  const [source, setSource] = useState<Source>(lastPlayer?.site ?? "chesscom");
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
        <PlayerSearch key={source} site={source} />
      )}
    </div>
  );
}

function PlayerSearch({ site }: { site: Site }) {
  const { lastPlayer, rememberPlayer } = useSettingsStore();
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
      setError((e as Error).message);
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
        defaultValue={lastPlayer?.site === site ? lastPlayer.username : ""}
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
        {error}
      </p>
    </form>
  );
}
