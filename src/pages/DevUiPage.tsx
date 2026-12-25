import { type ReactNode, useState } from "react";
import { GRADE_LABELS, GRADES } from "../analysis/grades";
import { GradeBadge } from "../components/board/GradeBadge";
import { Wordmark } from "../components/layout/Wordmark";
import { Button } from "../components/ui/Button";
import { SegmentedControl } from "../components/ui/SegmentedControl";
import { Sheet } from "../components/ui/Sheet";
import { Skeleton } from "../components/ui/Skeleton";
import { TextField } from "../components/ui/TextField";
import { Toast } from "../components/ui/Toast";
import { showToast } from "../components/ui/toastStore";
import { Toggle } from "../components/ui/Toggle";
import styles from "./DevUiPage.module.css";
import { usePageTitle } from "./usePageTitle";

const TEXT_STYLES = [
  "large-title",
  "title1",
  "title2",
  "title3",
  "headline",
  "body",
  "callout",
  "subhead",
  "footnote",
  "caption",
];

const COLORS = [
  "bg",
  "bg-elevated",
  "bg-grouped",
  "fill-secondary",
  "fill-tertiary",
  "label",
  "label-secondary",
  "label-tertiary",
  "separator",
  "tint",
  "tint-pressed",
  "success",
  "danger",
];

const BOARDS = ["slate", "walnut", "graphite", "sage"];

const SOURCES = [
  { value: "chesscom", label: "chess.com" },
  { value: "lichess", label: "lichess" },
  { value: "pgn", label: "PGN" },
] as const;

type SourceOption = (typeof SOURCES)[number]["value"];

export function DevUiPage() {
  usePageTitle("UI");

  return (
    <div className={styles.page}>
      <Showcase theme="light" />
      <Showcase theme="dark" />
    </div>
  );
}

function Showcase({ theme }: { theme: "light" | "dark" }) {
  const [source, setSource] = useState<SourceOption>("chesscom");
  const [toggled, setToggled] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div data-theme={theme} className={styles.theme}>
      <h1 className="text-title1">{theme === "light" ? "Light" : "Dark"}</h1>

      <Section title="Wordmark">
        <Wordmark />
      </Section>

      <Section title="Grade badges">
        <ul className={styles.grades}>
          {GRADES.map((grade) => (
            <li key={grade}>
              <GradeBadge grade={grade} size={32} />
              <GradeBadge grade={grade} />
              <GradeBadge grade={grade} size={16} />
              {GRADE_LABELS[grade]}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Button">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="text">Text</Button>
        <Button variant="destructive">Destructive</Button>
        <Button disabled>Disabled</Button>
      </Section>

      <Section title="SegmentedControl">
        <SegmentedControl
          label="Game source"
          options={SOURCES}
          value={source}
          onChange={setSource}
        />
      </Section>

      <Section title="TextField">
        <TextField label="chess.com username" />
      </Section>

      <Section title="Toggle">
        <Toggle
          aria-label="Example toggle"
          checked={toggled}
          onChange={setToggled}
        />
        <Toggle
          aria-label="Disabled toggle"
          checked={false}
          onChange={setToggled}
          disabled
        />
      </Section>

      <Section title="Sheet and toast">
        <Button variant="secondary" onClick={() => setSheetOpen(true)}>
          Open sheet
        </Button>
        <Button
          variant="secondary"
          onClick={() => showToast("Cached analyses cleared")}
        >
          Show toast
        </Button>
        <Toast>Static toast</Toast>
        <Sheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Example sheet"
        >
          <div className={styles.sheetBody}>
            <p>Close it with Esc, the close button or a click outside.</p>
            <Button onClick={() => setSheetOpen(false)}>Done</Button>
          </div>
        </Sheet>
      </Section>

      <Section title="Skeleton">
        <Skeleton width="60%" />
        <Skeleton />
        <Skeleton height={64} />
      </Section>

      <Section title="Type">
        <div className={styles.type}>
          {TEXT_STYLES.map((name) => (
            <p key={name} className={`text-${name}`}>
              {name} 0123456789
            </p>
          ))}
        </div>
      </Section>

      <Section title="Colors">
        <ul className={styles.swatches}>
          {COLORS.map((name) => (
            <li key={name} className="text-footnote">
              <span
                className={styles.swatch}
                style={{ background: `var(--${name})` }}
              />
              {name}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Board themes">
        {BOARDS.map((board) => (
          <div
            key={board}
            data-board={board}
            title={board}
            className={styles.board}
          />
        ))}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{title}</h2>
      <div className={styles.row}>{children}</div>
    </section>
  );
}
