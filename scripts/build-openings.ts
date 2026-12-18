import { readFileSync, writeFileSync } from "node:fs";
import { Chess } from "chess.js";
import { type Book, epd } from "../src/analysis/book";

// run with npm run openings after updating the files in scripts/data,
// they come from github.com/lichess-org/chess-openings
const book: Book = {};
const lengths = new Map<string, number>();

for (const volume of "abcde") {
  const rows = readFileSync(`scripts/data/${volume}.tsv`, "utf8")
    .trim()
    .split("\n")
    .slice(1);

  for (const row of rows) {
    const [eco, name, pgn] = row.split("\t");
    const chess = new Chess();
    chess.loadPgn(pgn!);
    const positions = chess.history({ verbose: true }).map((m) => epd(m.after));

    // positions on the way to an opening are book too, but they dont get its name.
    // otherwise 1. e4 would be called whatever the longest line starting with it is
    for (const position of positions) book[position] ??= "";

    // different move orders can end in the same position, the longer line knows more
    const last = positions.at(-1)!;
    if (positions.length > (lengths.get(last) ?? 0)) {
      book[last] = `${eco} ${name}`;
      lengths.set(last, positions.length);
    }
  }
}

writeFileSync("public/openings.json", JSON.stringify(book));
console.log(
  `${Object.keys(book).length} positions, ${lengths.size} of them with a name`,
);
