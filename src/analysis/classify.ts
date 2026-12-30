import { countLegalMoves } from "../chess960";
import type { PositionEval } from "../engine/uci";
import type { Ply } from "../import/types";
import { BRILLIANT, GREAT, MATE, MAX_POINTS_LOST, MISS } from "./config";
import { GRADES, type Grade } from "./grades";
import { isObviousCapture, isSacrifice } from "./see";
import { isGettingMated, lineWinPct, passedUpMate } from "./winPercent";

// win chances are for whoever made the move
export interface MoveReview {
  grade: Grade;
  winBefore: number;
  winAfter: number;
  // how much of the win chance the move threw away, 0 to 1
  pointsLost: number;
}

interface MoveToReview {
  ply: Ply;
  before: PositionEval;
  after: PositionEval;
  // the other sides move right before this one
  previousPly?: Ply;
  previous?: MoveReview;
  inBook: boolean;
}

export function reviewMove(move: MoveToReview): MoveReview {
  const winBefore = lineWinPct(move.before.lines[0]!);
  // after the move its the opponents turn, so this score is theirs and has to be flipped
  const winAfter = 100 - lineWinPct(move.after.lines[0]!);
  // two searches never agree exactly, so a fine move can look like it gained a little
  const pointsLost = Math.max(0, (winBefore - winAfter) / 100);

  const scores = { winBefore, winAfter, pointsLost };
  return { ...scores, grade: pickGrade(move, scores) };
}

// the order matters, the first one that fits wins
function pickGrade(
  { ply, before, after, previousPly, previous, inBook }: MoveToReview,
  { winBefore, winAfter, pointsLost }: Omit<MoveReview, "grade">,
): Grade {
  if (countLegalMoves(ply.fenBefore) === 1) return "forced";
  // some book lines are just bad, like 2...f6. chess.com calls those mistakes too
  if (inBook && pointsLost <= MAX_POINTS_LOST.inaccuracy) return "book";

  // scores after the move are the opponents, so a mate they have is positive there and
  // yours is negative. explain.ts reads them the same way
  const theirMate = after.lines[0]!.mate ?? 0;

  // a sacrifice that forces mate counts no matter how good the position already was.
  // without this the queen sacrifice that ends the opera game could never be brilliant,
  // because a mate in 2 is already a 100% win before its played
  const forcesMate = isGettingMated(after.lines[0]!);
  if (
    pointsLost <= BRILLIANT.maxPointsLost &&
    winAfter >= BRILLIANT.minWinAfter &&
    (winBefore <= BRILLIANT.maxWinBefore || forcesMate) &&
    // slowest check, so it goes last
    isSacrifice(ply)
  ) {
    return "brilliant";
  }

  const [best, second] = before.lines;
  const isTopMove = ply.uci === best!.pv[0];
  const minGap =
    (previous?.pointsLost ?? 0) >= GREAT.minOpponentLost
      ? GREAT.minGapAfterSlip
      : GREAT.minGap;
  if (
    isTopMove &&
    second &&
    (lineWinPct(best!) - lineWinPct(second)) / 100 >= minGap &&
    !isObviousCapture(ply, previousPly)
  ) {
    return "great";
  }

  if (
    previous &&
    previous.pointsLost >= MISS.minOpponentLost &&
    winBefore >= MISS.minWinBefore &&
    pointsLost >= MISS.minPointsLost &&
    winAfter >= MISS.minWinAfter &&
    winAfter < MISS.maxWinAfter
  ) {
    return "miss";
  }

  const yourMate = best!.mate ?? 0;
  if (
    !isTopMove &&
    yourMate <= MATE.missed &&
    passedUpMate(best!, after.lines[0]!) &&
    winAfter >= MISS.minWinAfter
  ) {
    return "miss";
  }

  if (isTopMove) return "best";
  return worse(byPointsLost(pointsLost), mateFloor(yourMate, -theirMate));
}

function byPointsLost(pointsLost: number): Grade {
  if (pointsLost < MAX_POINTS_LOST.best) return "best";
  if (pointsLost <= MAX_POINTS_LOST.excellent) return "excellent";
  if (pointsLost <= MAX_POINTS_LOST.good) return "good";
  if (pointsLost <= MAX_POINTS_LOST.inaccuracy) return "inaccuracy";
  if (pointsLost <= MAX_POINTS_LOST.mistake) return "mistake";
  return "blunder";
}

// mates are in moves from the movers side, positive when theyre giving it, negative when
// theyre getting it and 0 for none. this is the least a move other than the engines top
// one can get when a mate is involved, since win chance cant tell one mate from another
export function mateFloor(before: number, after: number): Grade | undefined {
  if (after < 0 && before >= 0) {
    if (-after <= MATE.allowed) return "mistake";
    if (-after <= MATE.slow) return "good";
  }
  // it was coming anyway, but now its sooner
  if (before < 0 && after < 0 && after > before) {
    return after - before >= MATE.sooner && -after <= MATE.allowed
      ? "mistake"
      : "excellent";
  }
  // still mating, just not the fastest way
  if (before > 0 && after > 0) return "excellent";
}

export const worse = (grade: Grade, other?: Grade) =>
  other && GRADES.indexOf(other) > GRADES.indexOf(grade) ? other : grade;

// a move needs the score from before and after it, so with n positions analyzed there are
// n - 1 moves to grade. already graded ones get passed in so nothing is done twice
export function reviewMoves(
  plies: Ply[],
  evals: PositionEval[],
  bookPlies: number,
  done: MoveReview[] = [],
): MoveReview[] {
  const reviews = [...done];
  for (let i = done.length; i < evals.length - 1; i++) {
    reviews.push(
      reviewMove({
        ply: plies[i]!,
        before: evals[i]!,
        after: evals[i + 1]!,
        previousPly: plies[i - 1],
        previous: reviews[i - 1],
        inBook: i < bookPlies,
      }),
    );
  }
  return reviews;
}
