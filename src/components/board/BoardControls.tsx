import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pause,
  Play,
} from "lucide-react";
import { useEffect } from "react";
import { useGameStore } from "../../store/gameStore";
import { IconButton } from "../ui/IconButton";
import styles from "./BoardControls.module.css";

const AUTOPLAY_MS = 1000;

export function BoardControls() {
  const { plies, currentPly, playing, goTo, flip, togglePlaying, playNext } =
    useGameStore();

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(playNext, AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [playing, currentPly, playNext]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const atStart = currentPly === 0;
  const atEnd = currentPly === plies.length;

  return (
    <div className={styles.controls}>
      <IconButton
        icon={ChevronsLeft}
        label="First move"
        disabled={atStart}
        onClick={() => goTo(0)}
      />
      <IconButton
        icon={ChevronLeft}
        label="Previous move"
        disabled={atStart}
        onClick={() => goTo(currentPly - 1)}
      />
      <IconButton
        icon={ChevronRight}
        label="Next move"
        disabled={atEnd}
        onClick={() => goTo(currentPly + 1)}
      />
      <IconButton
        icon={ChevronsRight}
        label="Last move"
        disabled={atEnd}
        onClick={() => goTo(plies.length)}
      />
      <IconButton icon={ArrowUpDown} label="Flip board" onClick={flip} />
      <IconButton
        icon={playing ? Pause : Play}
        label={playing ? "Pause moves" : "Play moves"}
        onClick={togglePlaying}
      />
    </div>
  );
}

function handleKey(e: KeyboardEvent) {
  const target = e.target as HTMLElement;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (target.closest("input, textarea, dialog")) return;
  // space already presses whatever button is focused
  if (e.key === " " && target.closest("button, a")) return;

  const { currentPly, plies, goTo, flip, togglePlaying, setTab } =
    useGameStore.getState();
  const actions: Record<string, () => void> = {
    ArrowLeft: () => goTo(currentPly - 1),
    ArrowRight: () => goTo(currentPly + 1),
    Home: () => goTo(0),
    End: () => goTo(plies.length),
    f: flip,
    " ": togglePlaying,
    1: () => setTab("review"),
    2: () => setTab("moves"),
  };
  const action = actions[e.key];
  if (!action) return;
  // home, end and space would scroll the page too
  e.preventDefault();
  action();
}
