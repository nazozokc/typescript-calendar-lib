import type { DateRange } from "@typescript-calendar-lib/core";
import type {
  CalendarKeyAction,
  CalendarState,
  CalendarStateOptions,
  Direction,
  MonthDirection,
} from "@typescript-calendar-lib/tui";
import {
  applyKeyAction as applyKeyActionToState,
  clearSelection,
  createCalendarState,
  getCursorDate,
  getSelectedDate,
  getSelectedRange,
  goToDate,
  goToMonth,
  goToToday,
  moveCursor,
  navigateMonth,
  navigateYear,
  sameStateOptions,
  selectDate,
  selectDateAt,
  selectRange,
  setCursorToDate,
  updateStateOptions,
} from "@typescript-calendar-lib/tui";
import { useCallback, useEffect, useRef, useState } from "react";

export interface UseCalendarStateOptions
  extends Pick<
    CalendarStateOptions,
    | "locale"
    | "holidayLocale"
    | "weekStart"
    | "today"
    | "highlight"
    | "range"
    | "isDateDisabled"
    | "selectionMode"
  > {
  initialYear?: number;
  initialMonth?: number;
  /**
   * 制御モードの表示年。指定すると `initialYear` より優先され、値が変わるたびに
   * その年月へ再構築される。月移動は内部状態を変えず `onMonthChange` に通知する。
   */
  year?: number;
  /** 制御モードの表示月 (1–12)。`year` と併用する */
  month?: number;
  /** 表示中の年月が変わったときに呼ばれる */
  onMonthChange?: (year: number, month: number) => void;
}

export interface UseCalendarStateReturn {
  /** 現在のカレンダー状態 */
  state: CalendarState;
  /** カーソルを指定方向に移動 (wrap around) */
  moveCursor: (direction: Direction) => void;
  /** 前月/翌月へ移動 */
  goNext: () => void;
  goPrev: () => void;
  /** 前年/翌年へ移動 */
  navigateYear: (direction: MonthDirection) => void;
  /** 指定した年月へジャンプ */
  goToMonth: (year: number, month: number) => void;
  /** 指定した日付の月へジャンプし、カーソルをその日付に置く */
  goToDate: (date: Date) => void;
  /** 今日の月へジャンプ */
  goToday: () => void;
  /** カーソル位置の日付を選択 */
  selectDate: () => void;
  /** 指定した日付へカーソルを移動する（当月に無ければ何もしない） */
  setCursorToDate: (date: Date) => void;
  /** 指定した日付を選択し、カーソルもそこへ移動する（当月に無ければ何もしない） */
  selectDateAt: (date: Date) => void;
  /** 範囲を直接設定して選択する（from/to は自動で整列される） */
  selectRange: (from: Date, to: Date) => void;
  /** 選択を解除 */
  clearSelection: () => void;
  /**
   * キーボード操作（矢印/PageUp/PageDown/Home/End/Escape）を適用する。
   * 制御モードでは表示月の変更を `onMonthChange` に委譲する。
   */
  applyKeyAction: (action: CalendarKeyAction) => void;
  /** カーソル位置の日付（null の場合あり） */
  cursorDate: Date | null;
  /** 選択済み日付（null の場合あり） */
  selectedDate: Date | null;
  /** 確定した選択範囲（range モードで確定した範囲）。未確定なら null */
  selectedRange: DateRange | null;
  /** ホバー中の日付（null の場合あり） */
  hoveredDate: Date | null;
  /** ホバー日付を更新する */
  setHoveredDate: (date: Date | null) => void;
}

/**
 * tui の不変状態マシンを包む React hook。
 * カレンダーのインタラクティブ操作をシンプルに利用できる。
 *
 * `options` の値（locale / weekStart / today / highlight / range / selectionMode /
 * initialYear / initialMonth）が変わると、カーソル・選択を保ったまま
 * 状態が再構築される。比較は値（Date は getTime）で行うため、インラインで
 * オプションを渡しても値が同じなら再構築されない。
 *
 * `today` を省略した場合、最初に解決された値が状態に固定され、以降も
 * 引き継がれる（毎レンダリング `new Date()` を渡さなくてよい）。
 */
export function useCalendarState(
  options: UseCalendarStateOptions = {},
): UseCalendarStateReturn {
  const [state, setState] = useState<CalendarState>(() =>
    createCalendarState(options),
  );

  // ホバー中の日付は React ローカル state で保持する（tui 状態には入れない）。
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);

  // 制御モード（year/month を外部から渡す）かどうか。
  // 制御モードでは月移動は内部状態を変えず onMonthChange に委譲する。
  const controlled = options.year !== undefined || options.month !== undefined;
  const controlledRef = useRef(controlled);
  controlledRef.current = controlled;

  // 最新 state を参照するための ref（controlled 分岐で同期的に次月を計算する）
  const stateRef = useRef(state);
  stateRef.current = state;

  // options の「値の変化」を検知して状態を再構築する。
  // 初回は prevOptions が同一なので何もしない。値が同じままの再レンダリング
  // でも何もしないため、インラインリテラルを毎回渡しても無限ループしない。
  const prevOptions = useRef(options);
  useEffect(() => {
    if (sameStateOptions(prevOptions.current, options)) return;
    const previous = prevOptions.current;
    prevOptions.current = options;
    setState((current) => updateStateOptions(current, options, previous));
  }, [options]);

  // onMonthChange: ref 経由で安定参照
  const onMonthChangeRef = useRef(options.onMonthChange);
  onMonthChangeRef.current = options.onMonthChange;

  // 表示月が変わったら onMonthChange を通知し、古い月を指すホバーをクリアする。
  // 制御モードでは props 側が月を決めているので再通知しない（二重通知の抑止）。
  const prevMonthRef = useRef({ year: state.year, month: state.month });
  useEffect(() => {
    const prev = prevMonthRef.current;
    if (prev.year !== state.year || prev.month !== state.month) {
      prevMonthRef.current = { year: state.year, month: state.month };
      setHoveredDate(null);
      if (!controlledRef.current) {
        onMonthChangeRef.current?.(state.year, state.month);
      }
    }
  }, [state.year, state.month]);

  return {
    state,
    moveCursor: useCallback(
      (direction: Direction) => setState((prev) => moveCursor(prev, direction)),
      [],
    ),
    goNext: useCallback(() => {
      if (controlledRef.current) {
        const next = navigateMonth(stateRef.current, "next");
        onMonthChangeRef.current?.(next.year, next.month);
        return;
      }
      setState((prev) => navigateMonth(prev, "next"));
    }, []),
    goPrev: useCallback(() => {
      if (controlledRef.current) {
        const next = navigateMonth(stateRef.current, "prev");
        onMonthChangeRef.current?.(next.year, next.month);
        return;
      }
      setState((prev) => navigateMonth(prev, "prev"));
    }, []),
    navigateYear: useCallback((direction: MonthDirection) => {
      if (controlledRef.current) {
        const next = navigateYear(stateRef.current, direction);
        onMonthChangeRef.current?.(next.year, next.month);
        return;
      }
      setState((prev) => navigateYear(prev, direction));
    }, []),
    goToMonth: useCallback((year: number, month: number) => {
      if (controlledRef.current) {
        const next = goToMonth(stateRef.current, year, month);
        onMonthChangeRef.current?.(next.year, next.month);
        return;
      }
      setState((prev) => goToMonth(prev, year, month));
    }, []),
    goToDate: useCallback((date: Date) => {
      if (controlledRef.current) {
        const next = goToDate(stateRef.current, date);
        onMonthChangeRef.current?.(next.year, next.month);
        return;
      }
      setState((prev) => goToDate(prev, date));
    }, []),
    goToday: useCallback(() => {
      if (controlledRef.current) {
        const next = goToToday(stateRef.current);
        onMonthChangeRef.current?.(next.year, next.month);
        return;
      }
      setState((prev) => goToToday(prev));
    }, []),
    selectDate: useCallback(() => setState((prev) => selectDate(prev)), []),
    setCursorToDate: useCallback(
      (date: Date) => setState((prev) => setCursorToDate(prev, date)),
      [],
    ),
    selectDateAt: useCallback(
      (date: Date) => setState((prev) => selectDateAt(prev, date)),
      [],
    ),
    selectRange: useCallback(
      (from: Date, to: Date) => setState((prev) => selectRange(prev, from, to)),
      [],
    ),
    clearSelection: useCallback(
      () => setState((prev) => clearSelection(prev)),
      [],
    ),
    applyKeyAction: useCallback((action: CalendarKeyAction) => {
      const current = stateRef.current;
      const next = applyKeyActionToState(current, action);
      if (controlledRef.current) {
        if (next.year !== current.year || next.month !== current.month) {
          onMonthChangeRef.current?.(next.year, next.month);
        }
        return;
      }
      setState(next);
    }, []),
    cursorDate: getCursorDate(state),
    selectedDate: getSelectedDate(state),
    selectedRange: getSelectedRange(state),
    hoveredDate,
    setHoveredDate,
  };
}

export type { Direction, MonthDirection };
