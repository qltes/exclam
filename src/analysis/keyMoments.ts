import type { MoveReview } from "./classify";
import { MAX_KEY_MOMENTS } from "./config";
import type { Grade } from "./grades";

const KEY_GRADES: Grade[] = [
  "brilliant",
  "great",
  "miss",
  "mistake",
  "blunder",
];

// the moves worth looking at, as indexes in the order they were played
export function keyMoments(reviews: MoveReview[]): number[] {
  const moments = reviews.flatMap(({ grade }, i) =>
    KEY_GRADES.includes(grade) ? [i] : [],
  );
  if (moments.length <= MAX_KEY_MOMENTS) return moments;

  // when there are too many the most expensive ones stay. a brilliant move costs nothing,
  // so it would always be the first to go, and its the last one youd want to miss
  const weight = (i: number) => {
    const { grade, pointsLost } = reviews[i]!;
    return grade === "brilliant" ? 1 : pointsLost;
  };
  return moments
    .sort((a, b) => weight(b) - weight(a))
    .slice(0, MAX_KEY_MOMENTS)
    .sort((a, b) => a - b);
}
