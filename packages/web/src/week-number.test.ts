import { describe, expect, test } from "vitest";
import { getWeekNumberForRow } from "./week-number.ts";

describe("getWeekNumberForRow", () => {
  test("日付を含まない行は null", () => {
    expect(
      getWeekNumberForRow(
        [null, null, null, null, null, null, null],
        2026,
        9,
        "sunday",
      ),
    ).toBeNull();
  });

  test("週開始が日曜なら getWeekOfYear を使う", () => {
    // 2026-09-06 (日) は第37週
    const row = [null, null, 6, 7, 8, 9, 10];
    expect(getWeekNumberForRow(row, 2026, 9, "sunday")).toBe(37);
  });

  test("週開始が月曜なら ISO 週番号を使う", () => {
    // 2026-09-07 (月) は ISO 第37週
    const row = [7, 8, 9, 10, 11, 12, 13];
    expect(getWeekNumberForRow(row, 2026, 9, "monday")).toBe(37);
  });

  test("行の先頭実セルを基準にする（週開始日に戻さない）", () => {
    // 2026-01 の先頭行。1/1 (木) は ISO 第1週
    const row = [null, null, null, null, 1, 2, 3];
    expect(getWeekNumberForRow(row, 2026, 1, "monday")).toBe(1);
  });
});
