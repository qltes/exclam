import { LibraryBig, Star, SunMoon } from "lucide-react";
import { Link, useMatch } from "react-router-dom";
import { formatDate, TIME_CLASS_LABELS } from "../../format";
import { useGameStore } from "../../store/gameStore";
import {
  type Appearance,
  APPEARANCES,
  useSettingsStore,
} from "../../store/settingsStore";
import { IconButton, IconLink } from "../ui/IconButton";
import { showToast } from "../ui/toastStore";
import styles from "./Toolbar.module.css";
import { Wordmark } from "./Wordmark";

const APPEARANCE_LABELS: Record<Appearance, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

// TODO settings button with its sheet (phase 4)
export function Toolbar() {
  const { appearance, setAppearance, lastPlayer } = useSettingsStore();
  const reviewing = useMatch("/review/:gameId");

  function cycleAppearance() {
    const next =
      APPEARANCES[APPEARANCES.indexOf(appearance) + 1] ?? APPEARANCES[0];
    setAppearance(next);
    // system often looks the same as the one before it, so say what changed
    showToast(`Appearance: ${APPEARANCE_LABELS[next]}`);
  }

  return (
    <header className={styles.toolbar}>
      <div className={styles.inner}>
        <Link to="/" aria-label="Exclam home" className={styles.home}>
          <Wordmark />
        </Link>
        {reviewing && <GameTitle />}
        <nav className={styles.actions}>
          {/* new tab, leaving the page would stop a review thats still running */}
          <a
            href="https://github.com/qltes/exclam"
            target="_blank"
            aria-label="Star on GitHub"
            className={styles.star}
          >
            <Star size={16} aria-hidden />
            <span className={styles.starText}>Star on GitHub</span>
          </a>
          {lastPlayer && (
            <IconLink
              icon={LibraryBig}
              label={`${lastPlayer.username}’s games`}
              to={`/u/${lastPlayer.site}/${encodeURIComponent(lastPlayer.username)}`}
            />
          )}
          <IconButton
            icon={SunMoon}
            label={`Appearance: ${APPEARANCE_LABELS[appearance]}`}
            onClick={cycleAppearance}
          />
        </nav>
      </div>
    </header>
  );
}

function GameTitle() {
  const game = useGameStore((s) => s.game);
  if (!game) return null;

  const details = [
    game.timeClass && TIME_CLASS_LABELS[game.timeClass],
    game.endedAt && formatDate(game.endedAt),
  ].filter(Boolean);
  return (
    <p className={styles.title}>
      {game.white.name} vs {game.black.name}
      <span className={styles.details}>{details.join(", ")}</span>
    </p>
  );
}
