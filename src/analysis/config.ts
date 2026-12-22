// every number you might want to tune lives here

export interface SearchLimits {
  depth: number;
  // most positions take well under a second, but now and then one gets stuck for 20.
  // the usual case is a mate the engine sees right away, where it then spends ages
  // working out the second best move
  maxMs: number;
}

export type DepthPreset = "fast" | "standard" | "deep";

export const DEPTH_PRESETS: Record<DepthPreset, SearchLimits> = {
  fast: { depth: 12, maxMs: 2_000 },
  standard: { depth: 16, maxMs: 5_000 },
  deep: { depth: 20, maxMs: 15_000 },
};

// lichess fitted this to real games, see lichess.org/page/accuracy
export const WIN_CURVE = 0.00368208;
// past 10 pawns nobody cares how much more winning it is
export const MAX_CP = 1000;

// points lost is how much of the win chance a move threw away, from 0 to 1.
// these are the most a move can lose and still get the grade, anything over is a blunder
export const MAX_POINTS_LOST = {
  best: 0.001,
  // chess.com hands out excellent about five times as often as good, for moves that lose
  // up to 3 or 4%. at 0.02 a lot of their excellent moves came out good here
  excellent: 0.035,
  good: 0.05,
  // the spec had 0.1. in a real game that gave black 4 mistakes where chess.com had 7,
  // and the three missing ones lost between 0.076 and 0.095
  inaccuracy: 0.075,
  mistake: 0.2,
};

export const BRILLIANT = {
  // two searches of the same position can differ by this much, so a sound sacrifice can
  // still look like it lost a little
  maxPointsLost: 0.03,
  // giving a piece away when youre already winning everything isnt impressive
  maxWinBefore: 90,
  // and it has to work
  minWinAfter: 50,
  // what you have to give up in pawns, after counting what you got for it.
  // 1 is already a knight for two pawns or a rook for a bishop and a pawn
  minSacrifice: 1,
};

export const GREAT = {
  // how much better the best move has to be than the second best. losing this much is
  // where blunders start, so every other move would have been one
  minGap: 0.2,
  // right after the other side slips up this much...
  minOpponentLost: 0.1,
  // ...it only has to be the one good way to cash in. chess.com called one like that great
  // with the next move 10% behind, but thats a single example so far
  minGapAfterSlip: 0.075,
};

export const MISS = {
  // the other side just slipped up...
  minOpponentLost: 0.1,
  minWinBefore: 70,
  // ...and you gave it right back
  minPointsLost: 0.1,
  // below this you went from winning to losing, thats just a mistake or a blunder
  minWinAfter: 30,
  maxWinAfter: 60,
};

// in moves, how close a mate has to be before it decides the grade. from about 600 moves in
// 151 chess.com reviews where a mate showed up on either side
export const MATE = {
  // walking into a mate this fast is at least a mistake, even when the game was already lost
  // and the win chance barely moves. chess.com did that 48 times out of 53
  allowed: 3,
  // one up to this long is still at least good, 41 out of 46. past it they mostly say excellent
  slow: 6,
  // already getting mated and making it come this many moves sooner, into one of the fast
  // ones above, is a mistake too. just one move sooner is excellent
  sooner: 3,
  // having a mate this short and playing something else is a miss
  missed: 3,
  // a slower mate instead is fine, unless you had mate in 1 and now its this far away
  slowed: 2,
};

// accuracy was compared to 214 accuracies from chess.com, from 107 daily, rapid, blitz and
// bullet games. it ends up 3.4 points off on average on games it wasnt tuned on
export const ACCURACY = {
  // how fast it drops with the win chance a move loses, this number is straight from lichess
  drop: 0.04354,
  // a plain average is way too kind to messy games, chess.com gives those 50 where the
  // average says 70. squaring it pulls those down and barely touches the clean ones
  power: 2,
  // add one when changing anything here or in accuracy.ts, so the game list drops the
  // scores saved before
  version: 3,
};

export const MAX_KEY_MOMENTS = 6;
