import { useEffect, useReducer, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { GameList } from "../components/library/GameList";
import { ImportBar } from "../components/library/ImportBar";
import { Button } from "../components/ui/Button";
import { SegmentedControl } from "../components/ui/SegmentedControl";
import { Skeleton } from "../components/ui/Skeleton";
import { TextField } from "../components/ui/TextField";
import { TIME_CLASS_LABELS } from "../format";
import type { GameMeta, Site, TimeClass } from "../import/types";
import { playerKey, useLibraryStore } from "../store/libraryStore";
import styles from "./LibraryPage.module.css";
import { usePageTitle } from "./usePageTitle";

export function LibraryPage() {
  const { source, username } = useParams();
  if (!username || (source !== "chesscom" && source !== "lichess")) {
    return <Navigate to="/" replace />;
  }
  return (
    <Library
      key={playerKey(source, username)}
      site={source}
      username={username}
    />
  );
}

const SITE_NAMES: Record<Site, string> = {
  chesscom: "chess.com",
  lichess: "lichess",
};

const TIME_CLASSES: Record<Site, TimeClass[]> = {
  chesscom: ["bullet", "blitz", "rapid", "daily"],
  lichess: ["bullet", "blitz", "rapid", "classical", "daily"],
};

function Library({ site, username }: { site: Site; username: string }) {
  const { player, games, loading, hasOlder, error, open, loadOlder } =
    useLibraryStore();
  // one for every search that failed on this page, only the last one shows
  const [openErrors, addError] = useReducer(
    (errors: string[], message: string) => [...errors, message],
    [],
  );
  const [timeClass, setTimeClass] = useState<TimeClass | "all">("all");
  const [search, setSearch] = useState("");
  const isOpen = player === playerKey(site, username);
  const loaded = isOpen ? games : [];
  const name = properName(loaded[0]) ?? username;
  // searching the same name again can work the second time, then its open
  const failed = openErrors.length > 0 && !isOpen;
  usePageTitle(failed ? "Find a player" : `${name} on ${SITE_NAMES[site]}`);

  useEffect(() => {
    if (isOpen) return;
    open(site, username).catch((e: Error) => addError(e.message));
  }, [isOpen, open, site, username]);

  if (failed) {
    return (
      <div className={styles.missing}>
        {/* the key makes it a new alert each time, screen readers skip one that didnt
            change and the same name can fail twice */}
        <div role="alert" key={openErrors.length}>
          <h1 className="text-title2">{openErrors.at(-1)}</h1>
        </div>
        <ImportBar player={{ site, username }} onError={addError} />
        <Link to="/" className={styles.link}>
          Go to the home page
        </Link>
      </div>
    );
  }

  const shown = loaded.filter(
    (game) =>
      (timeClass === "all" || game.timeClass === timeClass) &&
      matches(game, search),
  );
  const busy = !isOpen || loading;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className="text-title1">{name}</h1>
        <p className={styles.site}>{SITE_NAMES[site]}</p>
        <dl className={styles.ratings}>
          {latestRatings(loaded).map(([kind, rating]) => (
            <div key={kind}>
              <dt>{TIME_CLASS_LABELS[kind]}</dt>
              <dd className={styles.rating}>{rating}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className={styles.filters}>
        <div className={styles.classes}>
          <SegmentedControl
            label="Time control"
            options={[
              { value: "all", label: "All" },
              ...TIME_CLASSES[site].map((value) => ({
                value,
                label: TIME_CLASS_LABELS[value],
              })),
            ]}
            value={timeClass}
            onChange={setTimeClass}
          />
        </div>
        <TextField
          label="Opponent or opening"
          className={styles.search}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div>
        <GameList games={shown} />
        {!busy && !error && shown.length === 0 && (
          <p className={styles.note}>
            {loaded.length === 0
              ? "No games yet."
              : hasOlder
                ? "No matches so far. Load older games to look further back."
                : "No matches."}
          </p>
        )}
        {busy && <SkeletonRows count={loaded.length ? 3 : 8} />}
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        {!busy && (hasOlder || error) && (
          <Button variant="secondary" onClick={() => void loadOlder()}>
            {error ? "Try again" : "Load older games"}
          </Button>
        )}
      </div>
    </div>
  );
}

function SkeletonRows({ count }: { count: number }) {
  return (
    <div className={styles.skeletons} role="status" aria-label="Loading games">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={114} />
      ))}
    </div>
  );
}

const you = (game: GameMeta) => (game.you === "w" ? game.white : game.black);
const opponent = (game: GameMeta) =>
  game.you === "w" ? game.black : game.white;

// the url might say "ERIK", the games know how its really written
function properName(game: GameMeta | undefined) {
  return game && you(game).name;
}

function matches(game: GameMeta, search: string) {
  const text = `${opponent(game).name} ${game.openingName ?? ""}`;
  return text.toLowerCase().includes(search.trim().toLowerCase());
}

// games are newest first, so the first one of each kind has the current rating
function latestRatings(games: GameMeta[]) {
  const ratings = new Map<TimeClass, number>();
  for (const game of games) {
    const { rating } = you(game);
    // 960 has its own rating on both sites
    if (!game.timeClass || !rating || game.variant) continue;
    if (!ratings.has(game.timeClass)) ratings.set(game.timeClass, rating);
  }
  return [...ratings];
}
