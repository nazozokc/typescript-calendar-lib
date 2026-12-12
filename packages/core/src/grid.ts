import { firstDayOfMonth, lastDayOfMonth } from "./month.ts";
import type { WeekStart } from "./types.ts";
import { assertValidWeekStart, assertValidYearMonth } from "./validation.ts";

// ─── 月グリッド ───────────────────────────────────────────

/**
 * 月の日付グリッドを生成する（6行×7列）
 * 各セルは日数（1-31）または null（空欄）
 */
export function buildMonthGrid(
  year: number,
  month: number,
  weekStart: WeekStart,
): (number | null)[][] {
  assertValidYearMonth(year, month);
  assertValidWeekStart(weekStart);

  const daysInMonth = lastDayOfMonth(year, month).getDate();
  let skip = firstDayOfMonth(year, month).getDay();
  if (weekStart === "monday") {
    skip = (skip + 6) % 7;
  }

  const grid: (number | null)[][] = [];
  let day = 1;
  for (let week = 0; week < 6; week++) {
    const row: (number | null)[] = [];
    for (let col = 0; col < 7; col++) {
      if (day > daysInMonth || (week === 0 && col < skip)) {
        row.push(null);
      } else {
        row.push(day++);
      }
    }
    grid.push(row);
  }
  return grid;
}
