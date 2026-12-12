import { describe, expect, test } from "vitest";
import {
  resolveTextColorScheme,
  resolveTextTheme,
  TEXT_COLOR_SCHEMES,
  TEXT_THEMES,
} from "./theme.ts";

describe("resolveTextTheme", () => {
  test("省略時は default", () => {
    expect(resolveTextTheme()).toBe(TEXT_THEMES.default);
    expect(resolveTextTheme().frame).toBeNull();
  });

  test("名前で解決できる", () => {
    expect(resolveTextTheme("modern").frame?.topLeft).toBe("┌");
    expect(resolveTextTheme("modern").separator).toBe("│");
  });

  test("不明な名前は default にフォールバックする", () => {
    // @ts-expect-error 不明なテーマ名
    expect(resolveTextTheme("unknown")).toBe(TEXT_THEMES.default);
    // Object.prototype 由来のキーもフォールバックする
    // @ts-expect-error 不正なテーマ名
    expect(resolveTextTheme("constructor")).toBe(TEXT_THEMES.default);
    // @ts-expect-error 不正なテーマ名
    expect(resolveTextTheme("toString")).toBe(TEXT_THEMES.default);
  });

  test("カスタムテーマを受け付ける", () => {
    const custom = { cellWidth: 2, separator: "|", frame: null };
    expect(resolveTextTheme(custom)).toBe(custom);
  });
});

describe("resolveTextColorScheme", () => {
  test("省略時は default", () => {
    expect(resolveTextColorScheme()).toBe(TEXT_COLOR_SCHEMES.default);
  });

  test("default は range のみ黄色", () => {
    const s = resolveTextColorScheme("default");
    expect(s.range.fg).toBe(33);
    expect(s.day).toEqual({});
  });

  test("ocean は highlight が reverse", () => {
    const s = resolveTextColorScheme("ocean");
    expect(s.highlight.reverse).toBe(true);
    expect(s.title.fg).toBe(36);
  });

  test("Object.prototype 由来のキーは default にフォールバックする", () => {
    // @ts-expect-error 不正なスキーム名
    expect(resolveTextColorScheme("constructor")).toBe(
      TEXT_COLOR_SCHEMES.default,
    );
    // @ts-expect-error 不正なスキーム名
    expect(resolveTextColorScheme("toString")).toBe(TEXT_COLOR_SCHEMES.default);
  });

  test("カスタムスキームを受け付ける", () => {
    const custom = {
      title: { fg: 95 },
      weekday: {},
      day: {},
      weekend: {},
      today: {},
      highlight: {},
      range: {},
      dim: {},
      frame: {},
    };
    expect(resolveTextColorScheme(custom)).toBe(custom);
  });
});
