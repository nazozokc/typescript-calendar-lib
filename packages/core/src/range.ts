import { isSameDay } from "./date-math.ts";
import { assertValidDate } from "./validation.ts";

// ─── 日付範囲 ─────────────────────────────────────────────

/** 日付範囲（from <= to） */
export interface DateRange {
  from: Date;
  to: Date;
}

/**
 * 2つの日付を from <= to の順にソートした範囲を返す。
 * どちらかが null なら undefined（範囲なし）。
 */
export function sortRange(
  a: Date | null,
  b: Date | null,
): DateRange | undefined {
  if (a === null || b === null) return undefined;
  return a.getTime() <= b.getTime() ? { from: a, to: b } : { from: b, to: a };
}

/** 範囲（from/to）が有効であることを検証する */
function assertValidRange(from: Date, to: Date): void {
  assertValidDate(from);
  assertValidDate(to);
  if (from.getTime() > to.getTime()) {
    throw new RangeError("Invalid range: from must not be after to");
  }
}

/** 日付が範囲内に含まれるか */
export function isDateInRange(
  date: Date,
  range?: { from: Date; to: Date },
): boolean {
  if (!range) return false;
  assertValidRange(range.from, range.to);
  assertValidDate(date);
  // カレンダーの範囲は「日」単位。時刻を持つ端点でもその日終日を含む。
  // （セルの日付は 00:00 なので、単純なタイムスタンプ比較だと開始日が漏れる）
  const time = date.getTime();
  const afterStart =
    time >= range.from.getTime() || isSameDay(date, range.from);
  const beforeEnd = time <= range.to.getTime() || isSameDay(date, range.to);
  return afterStart && beforeEnd;
}

/** 日付が範囲の開始年から終了年までの月リストを返す */
export function getMonthRange(
  from: Date,
  to: Date,
): { year: number; month: number }[] {
  assertValidRange(from, to);
  const start = from.getFullYear() * 12 + from.getMonth();
  const end = to.getFullYear() * 12 + to.getMonth();
  return Array.from({ length: end - start + 1 }, (_, i) => {
    const n = start + i;
    return { year: Math.floor(n / 12), month: (n % 12) + 1 };
  });
}
