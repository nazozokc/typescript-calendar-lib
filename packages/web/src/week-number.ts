import type { WeekStart } from "@typescript-calendar-lib/core";
import {
  createDate,
  getISOWeek,
  getWeekOfYear,
} from "@typescript-calendar-lib/core";

// ─── 週番号 ───────────────────────────────────────────────

/**
 * グリッド 1 行の週番号を返す。日付を含まない行は null。
 *
 * 行の先頭実セルを基準にする。週開始日に戻すと 1 月の先頭行が前年の
 * 最終週（53）として表示されてしまうため。
 */
export function getWeekNumberForRow(
  row: readonly (number | null)[],
  year: number,
  month: number,
  weekStart: WeekStart,
): number | null {
  const firstDay = row.find((day) => day !== null);
  if (firstDay === undefined) return null;
  const firstDate = createDate(year, month - 1, firstDay);
  return weekStart === "monday"
    ? getISOWeek(firstDate)
    : getWeekOfYear(firstDate);
}
