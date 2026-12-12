import { createDate, lastDayOfMonth } from "@typescript-calendar-lib/core";
import { moveCursor, setCursorToDate } from "./cursor.ts";
import { navigateMonth, navigateYear } from "./navigation.ts";
import { clearSelection } from "./selection.ts";
import type { CalendarState, Direction, MonthDirection } from "./types.ts";

// ─── キーボード入力 ───────────────────────────────────────

/**
 * キーボード操作のアクション。
 * - カーソル移動（矢印キー）
 * - 月移動（PageUp/PageDown）
 * - 年移動（Ctrl/Shift + PageUp/PageDown）
 * - 月の先頭/末尾へ（Home/End）
 * - 選択解除（Escape）
 */
export type CalendarKeyAction =
  | Direction
  | MonthDirection
  | "prevYear"
  | "nextYear"
  | "firstDay"
  | "lastDay"
  | "clear";

/** キーイベントの修飾キー。年移動の判定に使う */
export interface KeyModifiers {
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

const KEY_ACTIONS: Record<string, CalendarKeyAction> = {
  ArrowRight: "right",
  ArrowLeft: "left",
  ArrowDown: "down",
  ArrowUp: "up",
  PageUp: "prev",
  PageDown: "next",
  Home: "firstDay",
  End: "lastDay",
  Escape: "clear",
};

/**
 * キーボードイベントの key からカレンダー操作を返す。該当なしは undefined。
 *
 * 修飾キー（Ctrl/Meta/Alt/Shift）付きの PageUp/PageDown は年移動になる。
 * 修飾キーを渡さない場合は従来どおり月移動のみを返す（後方互換）。
 */
export function keyToAction(
  key: string,
  modifiers: KeyModifiers = {},
): CalendarKeyAction | undefined {
  const withModifier =
    modifiers.ctrlKey === true ||
    modifiers.metaKey === true ||
    modifiers.altKey === true ||
    modifiers.shiftKey === true;
  if (withModifier) {
    if (key === "PageUp") return "prevYear";
    if (key === "PageDown") return "nextYear";
  }
  // Object.prototype 由来のキー（"constructor" 等）を誤って返さない
  return Object.hasOwn(KEY_ACTIONS, key) ? KEY_ACTIONS[key] : undefined;
}

/**
 * キーアクションを状態遷移として適用する。
 *
 * カーソル移動・月/年移動・月の先頭/末尾・選択解除を 1 か所に集約する。
 * React / Svelte の InteractiveCalendar は「表示月が変わったら通知」などの
 * フレームワーク固有のポリシーだけを持ち、状態遷移はここに委譲する。
 */
export function applyKeyAction<T>(
  state: CalendarState<T>,
  action: CalendarKeyAction,
): CalendarState<T> {
  switch (action) {
    case "prev":
      return navigateMonth(state, "prev");
    case "next":
      return navigateMonth(state, "next");
    case "prevYear":
      return navigateYear(state, "prev");
    case "nextYear":
      return navigateYear(state, "next");
    case "firstDay":
      return setCursorToDate(state, createDate(state.year, state.month - 1, 1));
    case "lastDay":
      return setCursorToDate(state, lastDayOfMonth(state.year, state.month));
    case "clear":
      return clearSelection(state);
    default:
      return isDirection(action) ? moveCursor(state, action) : state;
  }
}

function isDirection(action: string): action is Direction {
  return (
    action === "up" ||
    action === "down" ||
    action === "left" ||
    action === "right"
  );
}
