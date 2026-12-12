import { isSameDay } from "./date-math.ts";
import { isHoliday } from "./holidays.ts";
import { isDateInRange } from "./range.ts";
import type { HolidayLocale } from "./types.ts";
import { assertValidDate } from "./validation.ts";

// ─── セル状態 ─────────────────────────────────────────────

export interface CalendarCellState {
  isWeekend: boolean;
  /** 祝日かどうか（holidayLocale に従って判定。指定なしは "ja"） */
  isHoliday: boolean;
  isToday: boolean;
  isHighlight: boolean;
  isInRange: boolean;
  isDisabled: boolean;
}

/** 日付セルの表示状態を計算する */
export function getCalendarCellState(
  date: Date,
  options: {
    today?: Date;
    highlight?: Date;
    range?: { from: Date; to: Date };
    isDateDisabled?: (date: Date) => boolean;
    /** 祝日判定に使うロケール。省略時は "ja"（isHoliday のデフォルト） */
    holidayLocale?: HolidayLocale;
  } = {},
): CalendarCellState {
  assertValidDate(date);
  return {
    isWeekend: date.getDay() === 0 || date.getDay() === 6,
    isHoliday: isHoliday(date, options.holidayLocale),
    isToday: options.today !== undefined && isSameDay(date, options.today),
    isHighlight:
      options.highlight !== undefined && isSameDay(date, options.highlight),
    isInRange:
      options.range !== undefined && isDateInRange(date, options.range),
    isDisabled: options.isDateDisabled?.(date) ?? false,
  };
}
