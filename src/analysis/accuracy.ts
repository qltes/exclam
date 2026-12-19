import type { Color } from "chess.js";
import type { Ply } from "../import/types";
import type { MoveReview } from "./classify";
import { ACCURACY } from "./config";

export type Accuracy = Record<Color, number>;

// how good one move was from 0 to 100, going by how much win chance it lost. lichess fitted
// this curve: losing nothing is 100, losing 10% is about 64 and losing half is about 9
export function moveAccuracy({ winBefore, winAfter }: MoveReview) {
  const lost = winBefore - winAfter;
  const accuracy = 103.1668 * Math.exp(-ACCURACY.drop * lost) - 3.1669;
  return Math.min(Math.max(accuracy, 0), 100);
}

// the average of a players moves, bent so messy games score lower. see ACCURACY for why
export function gameAccuracy(plies: Ply[], reviews: MoveReview[]): Accuracy {
  const average = (color: Color) => {
    const moves = reviews
      // when theres only one legal move you cant get it wrong. book moves are out too, over
      // 70 games they put it about 5 points above chess.com, without them its about 1
      .filter(
        ({ grade }, i) =>
          plies[i]!.color === color && grade !== "forced" && grade !== "book",
      )
      .map(moveAccuracy);
    if (moves.length === 0) return 100;
    const mean = moves.reduce((a, b) => a + b, 0) / moves.length;
    return 100 * (mean / 100) ** ACCURACY.power;
  };
  return { w: average("w"), b: average("b") };
}
