import {
  assertValidDate,
  assertValidYear,
  assertValidYearMonth,
  createDate,
} from "./validation.ts";

// ─── 年月ユーティリティ ───────────────────────────────────

/**
 * 日付から 1 始まりの年月を取り出す。
 *
 * `new Date()` や状態から得た `Date` をそのままカレンダー API へ渡したいときに使う。
 * 年は 1–9999 の範囲で検証される。
 */
export function getYearMonth(date: Date): { year: number; month: number } {
  assertValidDate(date);
  const year = date.getFullYear();
  assertValidYear(year);
  return { year, month: date.getMonth() + 1 };
}

/** 月初日（1日）を返す */
export function firstDayOfMonth(year: number, month: number): Date {
  assertValidYearMonth(year, month);
  return createDate(year, month - 1, 1);
}

/** 月末日を返す */
export function lastDayOfMonth(year: number, month: number): Date {
  assertValidYearMonth(year, month);
  return createDate(year, month, 0);
}

/** 月の日数（1-31）を返す */
export function daysInMonth(year: number, month: number): number {
  assertValidYearMonth(year, month);
  return lastDayOfMonth(year, month).getDate();
}

/** グレゴリオ暦のうるう年判定（4で割れるが100では割れない、または400で割れる） */
export function isLeapYear(year: number): boolean {
  assertValidYear(year);
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}
