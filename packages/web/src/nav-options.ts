import { MAX_YEAR, MIN_YEAR } from "@typescript-calendar-lib/core";

// ─── ヘッダーの選択肢 ─────────────────────────────────────

/** 1–12 の月番号 */
export const MONTH_NUMBERS: readonly number[] = Object.freeze(
  Array.from({ length: 12 }, (_, i) => i + 1),
);

/**
 * 月/年セレクトに出す年の候補を返す。
 *
 * 表示年を中央に、前後 `span` 年を MIN_YEAR..MAX_YEAR で切り出す。
 */
export function getYearOptions(centerYear: number, span = 10): number[] {
  return Array.from(
    { length: span * 2 + 1 },
    (_, i) => centerYear - span + i,
  ).filter((year) => year >= MIN_YEAR && year <= MAX_YEAR);
}
