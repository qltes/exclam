import styles from "./CreditsPage.module.css";
import { usePageTitle } from "./usePageTitle";

const CREDITS = [
  {
    name: "Stockfish",
    use: "The engine that analyzes your games, in the Stockfish.js build.",
    license: "GPL-3.0",
    url: "https://github.com/nmrugg/stockfish.js",
  },
  {
    name: "chess.js",
    use: "Legal moves and reading PGNs.",
    license: "BSD-2-Clause",
    url: "https://github.com/jhlywa/chess.js",
  },
  {
    name: "react-chessboard",
    use: "The board.",
    license: "MIT",
    url: "https://github.com/Clariity/react-chessboard",
  },
  {
    name: "Chess pieces by Colin M.L. Burnett",
    use: (
      <>
        The piece drawings, from{" "}
        <a
          className={styles.link}
          href="https://commons.wikimedia.org/wiki/File:Chess_klt45.svg"
        >
          Wikimedia
        </a>
        .
      </>
    ),
    license: (
      <a
        className={styles.link}
        href="https://creativecommons.org/licenses/by-sa/3.0/"
      >
        CC BY-SA 3.0
      </a>
    ),
    url: "https://en.wikipedia.org/wiki/User:Cburnett",
  },
  {
    name: "lichess chess-openings",
    use: "Opening names.",
    license: "CC0",
    url: "https://github.com/lichess-org/chess-openings",
  },
  {
    name: "Lucide",
    use: "The icons in the toolbar and controls.",
    license: "ISC",
    url: "https://lucide.dev",
  },
];

export function CreditsPage() {
  usePageTitle("Credits");

  return (
    <div className={styles.page}>
      <h1 className="text-title1">Credits</h1>
      <p>
        Exclam is built on other people’s free work. Stockfish comes with its{" "}
        <a
          className={styles.link}
          href={`${import.meta.env.BASE_URL}engine/LICENSE.txt`}
        >
          full license text
        </a>
        , and its source code is linked below.
      </p>
      <p>
        Exclam itself is GPL-3.0, and{" "}
        <a className={styles.link} href="https://github.com/qltes/exclam">
          the code is on GitHub
        </a>
        .
      </p>
      <ul className={styles.list}>
        {CREDITS.map(({ name, use, license, url }) => (
          <li key={name} className={styles.credit}>
            <a href={url} className={styles.name}>
              {name}
            </a>
            <span className={styles.use}>{use}</span>
            <span>{license}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
