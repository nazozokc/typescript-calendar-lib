import type {
  CalendarCellState,
  HolidayLocale,
} from "@typescript-calendar-lib/core";
import {
  createDate,
  getCalendarCellState,
  isSameDay,
} from "@typescript-calendar-lib/core";
import {
  getCellStateClasses,
  getSelectionCellClasses,
  joinCellClassLists,
} from "./cell-classes.ts";

// ─── セルの view-model ────────────────────────────────────
// react / svelte の Calendar は「1 セル分の表示に必要な値」を同じ手順で
// 組み立てる。差分が出ないよう、計算はここに集約し各 UI は描画だけを行う。

/** composeDayCell に渡すセル状態オプション */
export interface ComposeDayCellOptions {
  today?: Date;
  /** 祝日の判定に使うロケール。省略時は "ja" */
  holidayLocale?: HolidayLocale;
  highlight?: Date;
  range?: { from: Date; to: Date };
  /** 範囲プレビュー（ホバー等の候補範囲） */
  rangePreview?: { from: Date; to: Date };
  hoveredDate?: Date | null;
  /** 選択済み日付（is-selected） */
  selectedDate?: Date | null;
  /** roving tabindex の対象日付（is-cursor / tabIndex=0） */
  focusDate?: Date | null;
  isDateDisabled?: (date: Date) => boolean;
}

/** 1 セル分の描画データ */
export interface DayCellViewModel {
  day: number;
  date: Date;
  state: CalendarCellState;
  /** セルに付与するクラス（クラスが無ければ undefined） */
  className: string | undefined;
  /** aria-selected に使う */
  isSelected: boolean;
  /** roving tabindex の対象（tabIndex=0 / data-cursor） */
  isFocusable: boolean;
}

/**
 * 1 セル分の表示データを組み立てる。
 *
 * Date・セル状態・クラス・aria 用の真偽値を 1 回の計算でまとめる。
 * Calendar はこの結果だけを参照するので、セルあたりの状態計算は 1 回になる。
 */
export function composeDayCell(
  year: number,
  month: number,
  day: number,
  options: ComposeDayCellOptions = {},
): DayCellViewModel {
  const date = createDate(year, month - 1, day);
  const state = getCalendarCellState(date, {
    today: options.today,
    holidayLocale: options.holidayLocale,
    highlight: options.highlight,
    range: options.range,
    isDateDisabled: options.isDateDisabled,
  });
  const className =
    joinCellClassLists(
      getCellStateClasses(state),
      getSelectionCellClasses(date, {
        range: options.range,
        rangePreview: options.rangePreview,
        hoveredDate: options.hoveredDate,
        selected: options.selectedDate,
        cursorDate: options.focusDate,
      }),
    ) || undefined;

  return {
    day,
    date,
    state,
    className,
    isSelected:
      options.selectedDate != null && isSameDay(date, options.selectedDate),
    isFocusable:
      options.focusDate != null && isSameDay(date, options.focusDate),
  };
}
