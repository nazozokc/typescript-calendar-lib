import { describe, expect, test } from "vitest";
import { getYearOptions, MONTH_NUMBERS } from "./nav-options.ts";

describe("MONTH_NUMBERS", () => {
  test("1–12 を返す", () => {
    expect(MONTH_NUMBERS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

describe("getYearOptions", () => {
  test("表示年を中央に前後10年を返す", () => {
    const years = getYearOptions(2026);
    expect(years).toHaveLength(21);
    expect(years[0]).toBe(2016);
    expect(years.at(-1)).toBe(2036);
  });

  test("MIN_YEAR より前は切り捨てる", () => {
    const years = getYearOptions(5);
    expect(years[0]).toBe(1);
    expect(years).toHaveLength(15);
  });

  test("MAX_YEAR より後は切り捨てる", () => {
    const years = getYearOptions(9995);
    expect(years.at(-1)).toBe(9999);
    expect(years).toHaveLength(15);
  });

  test("span を変更できる", () => {
    expect(getYearOptions(2026, 2)).toEqual([2024, 2025, 2026, 2027, 2028]);
  });
});
