import { isWhiteToMove } from "./analysis/winPercent";
import type { PositionEval } from "./engine/uci";
import type { Ply, Result, TimeClass } from "./import/types";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

export const TIME_CLASS_LABELS: Record<TimeClass, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Rapid",
  classical: "Classical",
  daily: "Daily",
};

export const formatResult = (result: Result) =>
  result === "1/2-1/2" ? "½-½" : result;

// always for white: +1.4, −0.6, M3, −M3, or the result once the game is over
export function formatEval({ fen, lines }: PositionEval) {
  const { scoreCp = 0, mate, pv } = lines[0]!;
  const whiteToMove = isWhiteToMove(fen);

  // no moves left, so either whoever is to move got mated or its stalemate
  if (pv.length === 0) {
    if (mate === undefined) return "½-½";
    return whiteToMove ? "0-1" : "1-0";
  }

  const side = whiteToMove ? 1 : -1;
  if (mate !== undefined) {
    return mate * side > 0 ? `M${Math.abs(mate)}` : `−M${Math.abs(mate)}`;
  }
  const pawns = (scoreCp * side) / 100;
  const size = Math.abs(pawns).toFixed(Math.abs(pawns) < 10 ? 1 : 0);
  if (size === "0.0") return size;
  return (pawns > 0 ? "+" : "−") + size;
}

// "12. Nf3" for white and "12... Nf6" for black
export function formatMove({ fenBefore, color, san }: Ply) {
  const number = fenBefore.split(" ")[5];
  return `${number}${color === "w" ? "." : "..."} ${san}`;
}

export function formatClock(ms: number) {
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = String(total % 60).padStart(2, "0");
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}

export function formatDate(time: number, now = Date.now()) {
  const sameYear = new Date(time).getFullYear() === new Date(now).getFullYear();
  return new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });
}

export function formatAge(time: number, now = Date.now()) {
  const age = now - time;
  if (age < HOUR) return `${Math.max(1, Math.floor(age / MINUTE))}m ago`;

  const midnight = new Date(now).setHours(0, 0, 0, 0);
  if (time >= midnight) return `${Math.floor(age / HOUR)}h ago`;
  // go back by date, not by 24 hours, some days have 23 or 25
  const yesterday = new Date(midnight);
  yesterday.setDate(yesterday.getDate() - 1);
  return time >= yesterday.getTime() ? "Yesterday" : formatDate(time, now);
}

export const formatMonth = (time: number) =>
  new Date(time).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
