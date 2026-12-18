import type { Ply } from "../import/types";

// position -> "C50 Italian Game", or an empty string for the ones on the way to a named opening
export type Book = Record<string, string>;

export interface Opening {
  // "C50 Italian Game"
  name?: string;
  // how many half-moves the game followed the book from the start
  bookPlies: number;
}

// a fen without its two move counters, so the same position always looks the same
// no matter which moves got there
export const epd = (fen: string) => fen.split(" ").slice(0, 4).join(" ");

let loading: Promise<Book> | undefined;

export function loadBook(): Promise<Book> {
  loading ??= fetch(`${import.meta.env.BASE_URL}openings.json`)
    .then((response) => response.json() as Promise<Book>)
    .catch(() => {
      // reviews still work without it, so just try again next time
      loading = undefined;
      return {};
    });
  return loading;
}

export function findOpening(plies: Ply[], book: Book): Opening {
  const entries = plies.map((ply) => book[epd(ply.fenAfter)]);
  const left = entries.indexOf(undefined);
  return {
    // looks at the whole game because you can leave the book and come back to it
    name: entries.findLast(Boolean),
    bookPlies: left === -1 ? plies.length : left,
  };
}
