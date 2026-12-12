import { describe, expect, test } from "vitest";
import { composeDayCell } from "./day-cell.ts";

const TODAY = new Date(2026, 8, 15); // 2026-09-15

describe("composeDayCell", () => {
  test("今日のセルに is-today が付く", () => {
    const cell = composeDayCell(2026, 9, 15, { today: TODAY });
    expect(cell.state.isToday).toBe(true);
    expect(cell.className).toContain("is-today");
  });

  test("土日のセルに is-weekend が付く", () => {
    const cell = composeDayCell(2026, 9, 19, {});
    expect(cell.state.isWeekend).toBe(true);
    expect(cell.className).toContain("is-weekend");
  });

  test("選択済み日付は is-selected と isSelected になる", () => {
    const cell = composeDayCell(2026, 9, 10, {
      selectedDate: new Date(2026, 8, 10),
    });
    expect(cell.isSelected).toBe(true);
    expect(cell.className).toContain("is-selected");
  });

  test("フォーカス日は is-cursor と isFocusable になる", () => {
    const cell = composeDayCell(2026, 9, 12, {
      focusDate: new Date(2026, 8, 12),
    });
    expect(cell.isFocusable).toBe(true);
    expect(cell.className).toContain("is-cursor");
  });

  test("選択不可日付は is-disabled になり state にも反映される", () => {
    const cell = composeDayCell(2026, 9, 13, {
      isDateDisabled: (date) => date.getDate() === 13,
    });
    expect(cell.state.isDisabled).toBe(true);
    expect(cell.className).toContain("is-disabled");
  });

  test("範囲内のセルに is-in-range が付く", () => {
    const cell = composeDayCell(2026, 9, 15, {
      range: { from: new Date(2026, 8, 10), to: new Date(2026, 8, 20) },
    });
    expect(cell.state.isInRange).toBe(true);
    expect(cell.className).toContain("is-in-range");
  });

  test("範囲端には is-range-start / is-range-end が付く", () => {
    const range = {
      from: new Date(2026, 8, 10),
      to: new Date(2026, 8, 20),
    };
    expect(composeDayCell(2026, 9, 10, { range }).className).toContain(
      "is-range-start",
    );
    expect(composeDayCell(2026, 9, 20, { range }).className).toContain(
      "is-range-end",
    );
  });

  test("クラスが無いセルは className が undefined", () => {
    // 2026-09-16 は水曜・祝日なし・今日でも選択でもない
    const cell = composeDayCell(2026, 9, 16, {});
    expect(cell.className).toBeUndefined();
  });

  test("date は year/month/day から正しく組み立てられる", () => {
    const cell = composeDayCell(2026, 9, 1, {});
    expect(cell.date).toEqual(new Date(2026, 8, 1));
  });
});
