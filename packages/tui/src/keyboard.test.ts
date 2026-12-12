import { describe, expect, test } from "vitest";
import { applyKeyAction, type CalendarKeyAction } from "./keyboard.ts";
import { createCalendarState } from "./state.ts";

const TODAY = new Date(2026, 8, 15); // 2026-09-15

function stateAt() {
  return createCalendarState({
    today: TODAY,
    initialYear: 2026,
    initialMonth: 9,
  });
}

describe("applyKeyAction", () => {
  test("矢印キーはカーソル移動", () => {
    const state = stateAt();
    const next = applyKeyAction(state, "right");
    expect(next.cursor).not.toEqual(state.cursor);
    expect(next.month).toBe(state.month);
  });

  test("prev / next は月移動", () => {
    const state = stateAt();
    expect(applyKeyAction(state, "prev").month).toBe(8);
    expect(applyKeyAction(state, "next").month).toBe(10);
  });

  test("prevYear / nextYear は年移動", () => {
    const state = stateAt();
    expect(applyKeyAction(state, "prevYear").year).toBe(2025);
    expect(applyKeyAction(state, "nextYear").year).toBe(2027);
  });

  test("firstDay / lastDay は月の端へカーソルを移す", () => {
    const state = stateAt();
    const first = applyKeyAction(state, "firstDay");
    expect(first.selectedDate).toBeNull();
    expect(first.monthData.cells.flat().find((c) => c.day === 1)?.isToday).toBe(
      false,
    );
    // カーソルは 1 日セル
    const cursorCell =
      first.monthData.cells[first.cursor!.row]![first.cursor!.col]!;
    expect(cursorCell.day).toBe(1);
    const last = applyKeyAction(state, "lastDay");
    const lastCell = last.monthData.cells[last.cursor!.row]![last.cursor!.col]!;
    expect(lastCell.day).toBe(30);
  });

  test("clear は選択を解除する", () => {
    const state = stateAt();
    const withSelection = { ...state, selectedDate: new Date(2026, 8, 10) };
    const cleared = applyKeyAction(withSelection, "clear");
    expect(cleared.selectedDate).toBeNull();
  });

  test("未知のアクションは状態を変えない", () => {
    const state = stateAt();
    // CalendarKeyAction の範囲外を意図的に渡す
    const next = applyKeyAction(state, "unknown" as CalendarKeyAction);
    expect(next).toBe(state);
  });
});
