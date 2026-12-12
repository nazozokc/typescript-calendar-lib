import type { CalendarOptions } from "@typescript-calendar-lib/core";
import {
  getMonthName,
  getYearMonth,
  sortRange,
} from "@typescript-calendar-lib/core";
import type { SelectionMode } from "@typescript-calendar-lib/tui";
import { keyToAction } from "@typescript-calendar-lib/tui";
import {
  createSwipeTracker,
  getYearOptions,
  MONTH_NUMBERS,
  uiString,
} from "@typescript-calendar-lib/web";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { useCallback, useEffect, useRef } from "react";
import { Calendar, type CalendarProps } from "./Calendar.tsx";
import { useCalendarState } from "./hooks.ts";
import type { CalendarSize } from "./size.ts";
import type {
  ColorSchemeName,
  ReactColorScheme,
  ReactTheme,
  ThemeName,
} from "./themes.ts";

export interface InteractiveCalendarProps {
  // ── useCalendarState オプション ──

  /** 表示開始年。既定は today の年 */
  initialYear?: number;
  /** 表示開始月 (1-12)。範囲外は正規化される */
  initialMonth?: number;
  /**
   * 表示開始位置を `Date` で指定する。`initialYear` / `initialMonth` を
   * 個別に指定した場合はそちらが優先される。
   */
  initialDate?: Date;
  /** 制御モードの表示年。指定すると initialYear より優先され、月移動は onMonthChange に委譲される */
  year?: number;
  /** 制御モードの表示月 (1-12) */
  month?: number;
  locale?: CalendarOptions["locale"];
  holidayLocale?: CalendarOptions["holidayLocale"];
  weekStart?: CalendarOptions["weekStart"];
  /** 各週の先頭に週番号（ISO/年始基準）を表示する */
  showWeekNumbers?: boolean;
  /** 選択方式。既定は "single"。範囲選択時はクリックのたびにアンカー→確定→リセットを交互に行う */
  selectionMode?: SelectionMode;
  /** ハイライト対象日 */
  highlight?: Date;
  /** 範囲プレビュー（ホバー等の候補範囲）。is-in-range-preview クラスで視覚化される */
  range?: { from: Date; to: Date };
  /** 今日の基準日。省略時は初回レンダリング時刻に解決される */
  today?: Date;
  /** 選択不可日付の判定。true を返した日付は選択・カーソル移動・ホバーの対象外になる */
  isDateDisabled?: (date: Date) => boolean;
  /** 表示中の年月が変わったときに呼ばれる */
  onMonthChange?: (year: number, month: number) => void;

  // ── Calendar の見た目 ──

  theme?: ThemeName | ReactTheme;
  colorScheme?: ColorSchemeName | ReactColorScheme;
  size?: CalendarSize;
  /** 狭い画面（スマホ等）でセルサイズと余白を自動調整する */
  responsive?: boolean;
  /** root 要素に追加するクラス。レイアウトや追加スタイルのフックに使う */
  className?: string;
  style?: CSSProperties;
  /** ヘッダーに前月/翌月・今日・月/年選択を表示する。既定は false */
  showNavigation?: boolean;
  /** 水平スワイプで月を移動する。既定は false（縦スクロールを妨げない） */
  swipeToNavigate?: boolean;
  /** セル内容のカスタムレンダリング。第4引数に該当日のデータが渡る */
  renderCell?: CalendarProps["renderCell"];
  /** 各セルに付与するユーザー定義データを解決する関数。実セルのみに呼ばれる */
  cellData?: (date: Date) => unknown;

  // ── イベント ──

  /** セルクリック時（キーボードの Enter/Space 含む）。クリックした日付は自動的に選択される。第2引数に該当日のデータが渡る */
  onDateClick?: (date: Date, data?: unknown) => void;
  /** セルホバー時 */
  onDateHover?: (date: Date) => void;
  /** カレンダーからマウスが離れたとき */
  onDateLeave?: () => void;
}

/**
 * `useCalendarState` と `Calendar` を一体化したインタラクティブカレンダー。
 * 内部で状態を管理し、以下の操作に対応する:
 *
 * - マウス: セルクリックで日付を選択（カーソルもそこへ移動） / ホバー追跡 /
 *   選択済み日付とホバー日付の間を範囲プレビュー表示
 * - キーボード: 矢印キー（カーソル移動）・PageUp/PageDown（月移動）・
 *   Enter/Space（クリックと同じ日付選択）
 */
export function InteractiveCalendar(props: InteractiveCalendarProps) {
  const {
    initialYear,
    initialMonth,
    initialDate,
    locale,
    holidayLocale,
    weekStart,
    showWeekNumbers,
    selectionMode,
    highlight,
    range,
    today,
    isDateDisabled,
    year,
    month,
    onMonthChange,
    theme,
    colorScheme,
    size,
    responsive,
    className,
    style,
    showNavigation = false,
    swipeToNavigate = false,
    renderCell,
    cellData,
    onDateClick,
    onDateHover,
    onDateLeave,
  } = props;

  // initialDate は initialYear / initialMonth のショートハンド。
  // 個別指定があればそちらを優先する。
  const initialFromDate =
    initialDate !== undefined ? getYearMonth(initialDate) : undefined;

  const hook = useCalendarState({
    initialYear: initialYear ?? initialFromDate?.year,
    initialMonth: initialMonth ?? initialFromDate?.month,
    year,
    month,
    locale,
    holidayLocale,
    weekStart,
    selectionMode,
    today,
    highlight,
    range,
    isDateDisabled,
    onMonthChange,
  });

  const {
    state,
    goPrev,
    goNext,
    goToday,
    goToMonth,
    selectDateAt,
    setHoveredDate,
    applyKeyAction,
  } = hook;
  const rootRef = useRef<HTMLDivElement>(null);

  // クリック（マウス・Enter/Space 共通）で日付を選択する。
  // 従来の onDateClick コールバックも引き続き発火し、第2引数に該当日のデータが渡る。
  const handleDateClick = useCallback(
    (date: Date, data?: unknown) => {
      selectDateAt(date);
      onDateClick?.(date, data);
    },
    [selectDateAt, onDateClick],
  );

  const handleDateHover = useCallback(
    (date: Date) => {
      setHoveredDate(date);
      onDateHover?.(date);
    },
    [setHoveredDate, onDateHover],
  );

  const handleDateLeave = useCallback(() => {
    setHoveredDate(null);
    onDateLeave?.();
  }, [setHoveredDate, onDateLeave]);

  // スワイプは pointerdown/up の座標差だけで判定する。クリック（タップ）は
  // 移動量が閾値未満なので選択動作と衝突しない。
  const swipeTracker = useRef(createSwipeTracker()).current;
  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!swipeToNavigate) return;
      swipeTracker.start(
        { x: event.clientX, y: event.clientY },
        event.pointerId,
      );
    },
    [swipeToNavigate, swipeTracker],
  );
  const handlePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!swipeToNavigate) {
        swipeTracker.cancel();
        return;
      }
      const direction = swipeTracker.end(
        { x: event.clientX, y: event.clientY },
        event.pointerId,
      );
      if (direction === "next") goNext();
      if (direction === "prev") goPrev();
    },
    [goNext, goPrev, swipeToNavigate, swipeTracker],
  );
  const handlePointerCancel = useCallback(() => {
    swipeTracker.cancel();
  }, [swipeTracker]);

  // 確定済みの選択範囲は、次のピックが始まるまでプレビューとして表示し続ける。
  // 未確定なら選択済み日付とホバー日付の間を範囲プレビューとして表示する。
  const rangePreview =
    hook.selectedRange ?? sortRange(hook.selectedDate, hook.hoveredDate);

  // カーソルが動いたときだけ、そのセルへフォーカスを移す（初回マウントでは動かさない）。
  // 位置のオブジェクトは状態再構築のたびに作り直されるため、参照ではなく row/col で比較する
  // （highlight などの無関係なオプション変更でフォーカスを奪わない）。
  const prevCursorRef = useRef(state.cursor);
  useEffect(() => {
    const prev = prevCursorRef.current;
    prevCursorRef.current = state.cursor;
    if (prev?.row === state.cursor?.row && prev?.col === state.cursor?.col) {
      return;
    }
    const btn = rootRef.current?.querySelector<HTMLButtonElement>(
      '[data-cursor="true"]',
    );
    btn?.focus();
  }, [state.cursor]);

  const handleKeyDown = useCallback(
    (e: Parameters<NonNullable<CalendarProps["onKeyDown"]>>[0]) => {
      const action = keyToAction(e.key, e);
      if (action === undefined) return;
      e.preventDefault();
      applyKeyAction(action);
    },
    [applyKeyAction],
  );

  const displayLocale = state.options.locale ?? "en";
  const years = getYearOptions(state.year);
  const months = MONTH_NUMBERS;

  const headerStart = showNavigation
    ? [
        <button
          key="prev"
          type="button"
          aria-label={uiString("previousMonth", displayLocale)}
          onClick={goPrev}
        >
          ‹
        </button>,
        <select
          key="month"
          aria-label={uiString("month", displayLocale)}
          value={state.month}
          onChange={(event) =>
            goToMonth(state.year, Number(event.currentTarget.value))
          }
        >
          {months.map((month) => (
            <option key={month} value={month}>
              {getMonthName(displayLocale, month)}
            </option>
          ))}
        </select>,
        <select
          key="year"
          aria-label={uiString("year", displayLocale)}
          value={state.year}
          onChange={(event) =>
            goToMonth(Number(event.currentTarget.value), state.month)
          }
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>,
      ]
    : undefined;

  const headerEnd = showNavigation
    ? [
        <button
          key="today"
          type="button"
          className="calendar-nav-today"
          onClick={goToday}
        >
          {uiString("goToToday", displayLocale)}
        </button>,
        <button
          key="next"
          type="button"
          aria-label={uiString("nextMonth", displayLocale)}
          onClick={goNext}
        >
          ›
        </button>,
      ]
    : undefined;

  return (
    <Calendar
      ref={rootRef}
      year={state.year}
      month={state.month}
      locale={state.options.locale}
      holidayLocale={state.options.holidayLocale}
      weekStart={state.options.weekStart}
      showWeekNumbers={showWeekNumbers}
      highlight={state.options.highlight}
      range={state.options.range}
      today={state.options.today}
      isDateDisabled={isDateDisabled}
      theme={theme}
      colorScheme={colorScheme}
      size={size}
      responsive={responsive}
      className={
        [className, swipeToNavigate ? "calendar-swipe" : ""]
          .filter(Boolean)
          .join(" ") || undefined
      }
      style={style}
      headerStart={headerStart}
      headerEnd={headerEnd}
      interactive
      renderCell={renderCell}
      cellData={cellData}
      selectedDate={hook.selectedDate}
      cursorDate={hook.cursorDate}
      hoveredDate={hook.hoveredDate}
      rangePreview={rangePreview}
      onDateClick={handleDateClick}
      onDateHover={handleDateHover}
      onDateLeave={handleDateLeave}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    />
  );
}
