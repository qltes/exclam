// best to worst, same order the grade table uses. forced sits last since it doesnt count for accuracy
export const GRADES = [
  "brilliant",
  "great",
  "best",
  "excellent",
  "good",
  "book",
  "inaccuracy",
  "mistake",
  "miss",
  "blunder",
  "forced",
] as const;

export type Grade = (typeof GRADES)[number];

export const GRADE_LABELS: Record<Grade, string> = {
  brilliant: "Brilliant",
  great: "Great",
  best: "Best",
  excellent: "Excellent",
  good: "Good",
  book: "Book",
  inaccuracy: "Inaccuracy",
  mistake: "Mistake",
  miss: "Miss",
  blunder: "Blunder",
  forced: "Forced",
};

// goes right after the move: "Qd2 is a blunder"
export const GRADE_VERDICTS: Record<Grade, string> = {
  brilliant: "is brilliant",
  great: "is a great move",
  best: "is the best move",
  excellent: "is excellent",
  good: "is good",
  book: "is a book move",
  inaccuracy: "is an inaccuracy",
  mistake: "is a mistake",
  miss: "is a miss",
  blunder: "is a blunder",
  forced: "is forced",
};

export const GRADE_MEANINGS: Record<Grade, string> = {
  brilliant: "A sacrifice that works.",
  great: "The only good move, everything else was a blunder.",
  best: "The engine’s first choice.",
  excellent: "As good as the best move, or nearly.",
  good: "Fine, but there was something better.",
  book: "Known opening theory.",
  inaccuracy: "Gave away a little of the advantage.",
  mistake: "Made the position clearly worse.",
  miss: "Let the opponent off after their mistake, or passed up a quick mate.",
  blunder: "Threw away a big part of the game.",
  forced: "The only legal move, so it doesn’t count.",
};

// worth showing the engines move for
export const hasBetterMove = (grade: Grade) =>
  ["inaccuracy", "mistake", "miss", "blunder"].includes(grade);
