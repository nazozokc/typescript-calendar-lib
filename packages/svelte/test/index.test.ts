import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, test, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import type { CalendarCellState } from "@typescript-calendar-lib/core";
import { tick } from "svelte";
import Calendar from "../src/Calendar.svelte";
import InteractiveCalendar from "../src/InteractiveCalendar.svelte";
import { isSizeName } from "../src/size.js";
import HookHarness from "./HookHarness.svelte";

const TODAY = new Date(2026, 8, 15); // 2026-09-15

afterEach(cleanup);

// ─── useCalendarState ────────────────────────────────────

describe("useCalendarState", () => {
  test("初期状態は指定月を表示", () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    expect(screen.getByTestId("title").textContent).toBe("September 2026");
  });

  test("カーソルは今日の日付を指す", () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    expect(screen.getByTestId("cursor").textContent).toBe(TODAY.toISOString());
  });

  test("翌月に移動できる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("next"));
    expect(screen.getByTestId("title").textContent).toBe("October 2026");
  });

  test("前月に移動できる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("prev"));
    expect(screen.getByTestId("title").textContent).toBe("August 2026");
  });

  test("今日にジャンプできる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("next"));
    await fireEvent.click(screen.getByTestId("next"));
    await fireEvent.click(screen.getByTestId("today"));
    expect(screen.getByTestId("title").textContent).toBe("September 2026");
  });

  test("カーソルを右に動かせる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    const before = screen.getByTestId("cursor").textContent;
    await fireEvent.click(screen.getByTestId("right"));
    const after = screen.getByTestId("cursor").textContent;
    expect(after).not.toBe(before);
  });

  test("日付を選択できる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("select"));
    expect(screen.getByTestId("selected").textContent).toBe(
      TODAY.toISOString(),
    );
  });
});

// ─── useCalendarState マウス操作ヘルパー ─────────────────

describe("useCalendarState マウス操作ヘルパー", () => {
  test("選択を解除できる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("select"));
    await fireEvent.click(screen.getByTestId("clear"));
    expect(screen.getByTestId("selected").textContent).toBe("null");
  });

  test("setCursorToDate でカーソルが指定日付へ移動する", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("cursor-to"));
    expect(screen.getByTestId("cursor").textContent).toBe(
      new Date(2026, 8, 20).toISOString(),
    );
  });

  test("setCursorToDate は当月外の日付では no-op", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("cursor-to-outside"));
    expect(screen.getByTestId("cursor").textContent).toBe(TODAY.toISOString());
  });

  test("selectDateAt で指定日付が選択されカーソルも移動する", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("select-at"));
    expect(screen.getByTestId("selected").textContent).toBe(
      new Date(2026, 8, 20).toISOString(),
    );
    expect(screen.getByTestId("cursor").textContent).toBe(
      new Date(2026, 8, 20).toISOString(),
    );
  });

  test("selectDateAt は当月外の日付では no-op", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("select-at-outside"));
    expect(screen.getByTestId("selected").textContent).toBe("null");
  });

  test("hoveredDate は初期状態で null", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    expect(screen.getByTestId("hovered").textContent).toBe("null");
  });

  test("setHoveredDate でホバー日付を更新・クリアできる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("hover"));
    expect(screen.getByTestId("hovered").textContent).toBe(
      new Date(2026, 8, 20).toISOString(),
    );
    await fireEvent.click(screen.getByTestId("unhover"));
    expect(screen.getByTestId("hovered").textContent).toBe("null");
  });

  test("月移動で hoveredDate がクリアされる", async () => {
    render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("hover"));
    await fireEvent.click(screen.getByTestId("next"));
    expect(screen.getByTestId("hovered").textContent).toBe("null");
  });
});

// ─── useCalendarState 範囲選択 ───────────────────────────

describe("useCalendarState 範囲選択", () => {
  test("range モードで 2 回クリックすると選択範囲が確定する", async () => {
    render(HookHarness, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        selectionMode: "range",
      },
    });
    await fireEvent.click(screen.getByTestId("select-at-10"));
    expect(screen.getByTestId("selected-range").textContent).toBe("null");
    await fireEvent.click(screen.getByTestId("select-at-15"));
    expect(screen.getByTestId("selected-range").textContent).toBe(
      `${new Date(2026, 8, 10).toISOString()}→${new Date(2026, 8, 15).toISOString()}`,
    );
  });

  test("逆順クリックでも範囲が正しく整列される", async () => {
    render(HookHarness, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        selectionMode: "range",
      },
    });
    await fireEvent.click(screen.getByTestId("select-at-15"));
    await fireEvent.click(screen.getByTestId("select-at-10"));
    expect(screen.getByTestId("selected-range").textContent).toBe(
      `${new Date(2026, 8, 10).toISOString()}→${new Date(2026, 8, 15).toISOString()}`,
    );
  });
});

// ─── useCalendarState options 更新 ──────────────────────

describe("useCalendarState options 更新", () => {
  test("highlight の変更が状態に反映される", async () => {
    const first = new Date(2026, 8, 10);
    const result = render(HookHarness, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        highlight: first,
      },
    });
    expect(screen.getByTestId("highlight").textContent).toBe(
      first.toISOString(),
    );

    const next = new Date(2026, 8, 11);
    await result.rerender({ highlight: next });
    expect(screen.getByTestId("highlight").textContent).toBe(
      next.toISOString(),
    );
  });

  test("range の変更が状態に反映される", async () => {
    const result = render(HookHarness, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        range: { from: new Date(2026, 8, 1), to: new Date(2026, 8, 15) },
      },
    });
    expect(screen.getByTestId("range-count").textContent).toBe("15");

    await result.rerender({
      range: { from: new Date(2026, 8, 1), to: new Date(2026, 8, 10) },
    });
    expect(screen.getByTestId("range-count").textContent).toBe("10");
  });

  test("today の変更が状態に反映される", async () => {
    const result = render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    expect(screen.getByTestId("today-cell").textContent).toBe("15");

    await result.rerender({ today: new Date(2026, 8, 20) });
    expect(screen.getByTestId("today-cell").textContent).toBe("20");
  });

  test("ナビゲーション後に options を変更しても表示月が初期値に戻らない", async () => {
    const result = render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 9, today: TODAY },
    });
    await fireEvent.click(screen.getByTestId("next"));
    expect(screen.getByTestId("title").textContent).toBe("October 2026");

    // highlight の変更は表示月を September に引き戻さない
    await result.rerender({ highlight: new Date(2026, 8, 10) });
    expect(screen.getByTestId("title").textContent).toBe("October 2026");
  });

  test("initialMonth が範囲外でも options 更新後に state と monthData が乖離しない", async () => {
    const result = render(HookHarness, {
      props: { initialYear: 2026, initialMonth: 13, today: TODAY },
    });
    expect(screen.getByTestId("title").textContent).toContain("January 2027");

    // 別オプション（locale）の変更で再構築されても正規化済みの位置を維持する
    await result.rerender({ locale: "ja" });
    expect(screen.getByTestId("title").textContent).toBe("1月 2027");
  });
});

// ─── Calendar component ─────────────────────────────────

describe("Calendar", () => {
  test("タイトルとセルが描画される", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, today: TODAY },
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
    expect(container.querySelectorAll("td")).not.toHaveLength(0);
    expect(container.querySelectorAll("button")).toHaveLength(0);
  });

  test("interactive モードではセル内に button がレンダリングされる", () => {
    render(Calendar, {
      props: { year: 2026, month: 9, interactive: true, today: TODAY },
    });
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(0);
    // テーブルセルのセマンティクスを保つため button は td の内側にある
    expect(buttons[0]!.closest("td")).not.toBeNull();
  });

  test("セルクリックで onDateClick が呼ばれる", () => {
    const onClick = vi.fn();
    render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        today: TODAY,
        onDateClick: onClick,
      },
    });
    const cells = screen.getAllByRole("button");
    fireEvent.click(cells[0]!);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]![0]).toBeInstanceOf(Date);
  });

  test("セルホバーで onDateHover が呼ばれる", () => {
    const onHover = vi.fn();
    render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        today: TODAY,
        onDateHover: onHover,
      },
    });
    const cells = screen.getAllByRole("button");
    fireEvent.mouseEnter(cells[0]!);
    expect(onHover).toHaveBeenCalledTimes(1);
  });

  test("interactive モードで calendar-interactive クラスがつく", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, interactive: true, today: TODAY },
    });
    expect(container.firstChild).toHaveClass("calendar-interactive");
  });

  test("responsive 有効で calendar-responsive クラスがつく", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, responsive: true, today: TODAY },
    });
    expect(container.firstChild).toHaveClass("calendar-responsive");
  });

  test("responsive 未指定では calendar-responsive クラスがつかない", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, today: TODAY },
    });
    expect(container.firstChild).not.toHaveClass("calendar-responsive");
  });

  test("逆転した range は RangeError", () => {
    expect(() =>
      render(Calendar, {
        props: {
          year: 2026,
          month: 9,
          range: { from: new Date(2026, 8, 15), to: new Date(2026, 8, 1) },
        },
      }),
    ).toThrow(RangeError);
  });

  test("isSizeName は組み込みサイズ名のみ true", () => {
    expect(isSizeName("sm")).toBe(true);
    expect(isSizeName("md")).toBe(true);
    expect(isSizeName("lg")).toBe(true);
    expect(isSizeName("xl" as never)).toBe(false);
    expect(isSizeName({ width: 48 })).toBe(false);
  });

  test("未知のサイズ名文字列でもクラッシュしない", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, size: "xl" as never },
    });
    const root = container.firstChild as HTMLElement;
    expect(root.className).not.toContain("calendar-size");
    expect(root.querySelectorAll("td")).not.toHaveLength(0);
  });
});

// ─── Calendar の視覚プロップ ─────────────────────────────

describe("Calendar の視覚プロップ", () => {
  test("theme 名に対応するクラスが付く", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, theme: "modern", today: TODAY },
    });
    expect(container.firstChild).toHaveClass("calendar-theme-modern");
  });

  test("カスタムテーマのクラスが付く", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        theme: { className: "my-cal" },
        today: TODAY,
      },
    });
    expect(container.firstChild).toHaveClass("my-cal");
  });

  test("未知のテーマ名は default にフォールバックする", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, theme: "unknown" as never, today: TODAY },
    });
    expect(container.firstChild).toHaveClass("calendar-theme-default");
  });

  test("colorScheme で CSS 変数が設定される", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, colorScheme: "ocean", today: TODAY },
    });
    const root = container.firstChild as HTMLElement;
    expect(root.style.getPropertyValue("--cal-bg")).toBe("#f0f9ff");
  });

  test("カスタムカラースキームが反映される", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        colorScheme: { "--cal-bg": "#123456" },
        today: TODAY,
      },
    });
    const root = container.firstChild as HTMLElement;
    expect(root.style.getPropertyValue("--cal-bg")).toBe("#123456");
  });

  test("未知のカラースキーム名は default にフォールバックする", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        colorScheme: "unknown" as never,
        today: TODAY,
      },
    });
    const root = container.firstChild as HTMLElement;
    expect(root.style.getPropertyValue("--cal-bg")).toBe("#ffffff");
  });

  test("size 名でサイズクラスが付く", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, size: "lg", today: TODAY },
    });
    expect(container.firstChild).toHaveClass("calendar-size-lg");
  });

  test("カスタムサイズで CSS 変数が設定される", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        size: { width: 48, height: 40 },
        today: TODAY,
      },
    });
    const root = container.firstChild as HTMLElement;
    expect(root.style.getPropertyValue("--cal-cell-w")).toBe("48px");
    expect(root.style.getPropertyValue("--cal-cell-h")).toBe("40px");
  });

  test("style で CSS 変数を上書きできる", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, style: { "--cal-bg": "#000000" } },
    });
    const root = container.firstChild as HTMLElement;
    expect(root.style.getPropertyValue("--cal-bg")).toBe("#000000");
  });

  test("locale でタイトルと言語が変わる", () => {
    render(Calendar, { props: { year: 2026, month: 9, locale: "ja" } });
    expect(screen.getByText("9月 2026")).toBeTruthy();
  });

  test("weekStart=monday で月曜始まりになる", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, weekStart: "monday" },
    });
    const header = container.querySelectorAll("th");
    expect(header[0]!.textContent).toBe("Mon");
  });

  test("範囲外の month は RangeError（fail fast）", () => {
    expect(() => render(Calendar, { props: { year: 2026, month: 0 } })).toThrow(
      RangeError,
    );
    expect(() =>
      render(Calendar, { props: { year: 2026, month: 13 } }),
    ).toThrow(RangeError);
  });
});

// ─── Calendar showWeekNumbers ────────────────────────────

describe("Calendar showWeekNumbers", () => {
  test("showWeekNumbers で行先頭に週番号が表示される", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        weekStart: "monday",
        showWeekNumbers: true,
      },
    });
    const weekHeader = container.querySelector("th.calendar-week[scope='col']");
    expect(weekHeader).not.toBeNull();
    expect(weekHeader).toHaveAttribute("aria-label", "Week number");
    const week = container.querySelector("th.calendar-week[scope='row']");
    expect(week).not.toBeNull();
    expect(week!.textContent).toBe("36");
    // 行ヘッダーの accessible name はラベル＋番号で行ごとに一意
    const weekCells = container.querySelectorAll(
      "th.calendar-week[scope='row']",
    );
    const labels = [...weekCells].map((td) => td.getAttribute("aria-label"));
    expect(labels).toContain("Week number 36");
    expect(new Set(labels).size).toBe(labels.length);
  });

  test("1月の先頭行は前年ではなく第1週になる", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 1,
        weekStart: "sunday",
        showWeekNumbers: true,
      },
    });
    const week = container.querySelector("th.calendar-week[scope='row']");
    expect(week?.textContent).toBe("1");
    expect(week).toHaveAttribute("aria-label", "Week number 1");
  });

  test("曜日ヘッダーに scope=col がつく", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9 },
    });
    expect(container.querySelectorAll("thead th[scope='col']")).toHaveLength(7);
  });

  test("showWeekNumbers 未指定では週番号セルが表示されない", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9 },
    });
    expect(container.querySelector(".calendar-week")).toBeNull();
  });
});

// ─── Calendar selected / cursorDate ──────────────────────

describe("Calendar selected / cursorDate", () => {
  test("table は h2 を aria-labelledby で参照する", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9 },
    });
    const heading = container.querySelector("h2");
    expect(heading).not.toBeNull();
    const id = heading!.id;
    expect(id).toBeTruthy();
    expect(heading).toHaveTextContent("September 2026");
    const table = container.querySelector("table");
    expect(table).toHaveAttribute("aria-labelledby", id);
    // 同じ文言を aria-label にも重ねると読み上げが二重になるため付けない
    expect(table).not.toHaveAttribute("aria-label");
  });

  test("selectedDate の日にちに is-selected クラスが付く", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        selectedDate: new Date(2026, 8, 10),
        today: TODAY,
      },
    });
    const cell = container.querySelector("td.is-selected");
    expect(cell).not.toBeNull();
    expect(cell!.textContent).toBe("10");
  });

  test("selectedDate で選択日を指定できる", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        selectedDate: new Date(2026, 8, 11),
        today: TODAY,
      },
    });
    const cell = container.querySelector("td.is-selected");
    expect(cell).not.toBeNull();
    expect(cell!.textContent).toBe("11");
  });

  test("cursorDate の日にちに is-cursor クラスが付く", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        cursorDate: new Date(2026, 8, 12),
        today: TODAY,
      },
    });
    const cell = container.querySelector("td.is-cursor");
    expect(cell).not.toBeNull();
    expect(cell!.textContent).toBe("12");
  });

  test("当月外の selectedDate にはクラスが付かない", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        selectedDate: new Date(2026, 10, 5),
        today: TODAY,
      },
    });
    expect(container.querySelector("td.is-selected")).toBeNull();
  });

  test("interactive で selectedDate の gridcell に aria-selected=true が付く", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        selectedDate: new Date(2026, 8, 10),
        today: TODAY,
      },
    });
    const selected = container.querySelector('td[aria-selected="true"]');
    expect(selected).not.toBeNull();
    expect(selected!.textContent).toBe("10");
  });

  test("button には aria-pressed を付けない（aria-selected に一本化）", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        selectedDate: new Date(2026, 8, 10),
        today: TODAY,
      },
    });
    const buttons = container.querySelectorAll("button");
    expect(buttons.length).toBeGreaterThan(1);
    for (const button of buttons) {
      expect(button).not.toHaveAttribute("aria-pressed");
    }
  });

  test("today のセルに aria-current=date が付く", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, interactive: true, today: TODAY },
    });
    const current = container.querySelector('td[aria-current="date"]');
    expect(current).not.toBeNull();
    expect(current!.textContent).toBe("15");
  });

  test("非 interactive では aria 属性は付かない", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        selectedDate: new Date(2026, 8, 10),
        cursorDate: new Date(2026, 8, 12),
        today: TODAY,
      },
    });
    expect(container.querySelector("button")).toBeNull();
    // クラス付与は interactive の有無に関わらず行われる
    expect(container.querySelector("td.is-selected")).not.toBeNull();
    expect(container.querySelector("td.is-cursor")).not.toBeNull();
  });
});

// ─── Calendar マウス操作プロップ ──────────────────────────

describe("Calendar マウス操作プロップ", () => {
  test("hoveredDate のセルに is-hovered クラスがつく", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        today: TODAY,
        hoveredDate: new Date(2026, 8, 10),
      },
    });
    const hovered = container.querySelector("td.is-hovered");
    expect(hovered).not.toBeNull();
    expect(hovered!.textContent).toBe("10");
    const other = container.querySelector("td:not(.is-hovered)");
    expect(other).not.toBeNull();
  });

  test("rangePreview 内のセルに is-in-range-preview クラスがつく", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        today: TODAY,
        rangePreview: { from: new Date(2026, 8, 5), to: new Date(2026, 8, 10) },
      },
    });
    const preview = container.querySelectorAll("td.is-in-range-preview");
    expect(preview.length).toBe(6); // 5日〜10日
  });

  test("マウス離脱で onDateLeave が呼ばれる", () => {
    const onLeave = vi.fn();
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        today: TODAY,
        onDateLeave: onLeave,
      },
    });
    fireEvent.mouseLeave(container.firstChild!);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });

  test("非インタラクティブでは onDateLeave は呼ばれない", () => {
    const onLeave = vi.fn();
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, today: TODAY, onDateLeave: onLeave },
    });
    fireEvent.mouseLeave(container.firstChild!);
    expect(onLeave).not.toHaveBeenCalled();
  });
});

// ─── Calendar cellData / renderCell / onDateClick ────────

describe("Calendar cellData / renderCell / onDateClick", () => {
  test("renderCell の第4引数に cellData のデータが渡る", () => {
    render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        today: TODAY,
        cellData: (date: Date) =>
          date.getDate() === 15 ? "holiday" : undefined,
        renderCell: (
          _day: number,
          _date: Date,
          _state: CalendarCellState,
          data?: unknown,
        ) => (data === undefined ? "none" : String(data)),
      },
    });
    expect(screen.getByText("holiday")).toBeTruthy();
    expect(screen.getAllByText("none").length).toBeGreaterThan(0);
  });

  test("interactive 時も renderCell が button の子として描画される", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        today: TODAY,
        interactive: true,
        cellData: (date: Date) =>
          date.getDate() === 15 ? "holiday" : undefined,
        renderCell: (
          day: number,
          _date: Date,
          _state: CalendarCellState,
          data?: unknown,
        ) => (data === undefined ? String(day) : String(data)),
      },
    });
    const btn = container.querySelector(
      'button[aria-label="September 15, 2026"]',
    );
    expect(btn).not.toBeNull();
    expect(btn!.textContent).toBe("holiday");
  });

  test("cellData 未指定時は renderCell の第4引数が undefined", () => {
    render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        today: TODAY,
        renderCell: (
          _day: number,
          _date: Date,
          _state: CalendarCellState,
          data?: unknown,
        ) => (data === undefined ? "none" : "has"),
      },
    });
    expect(screen.getAllByText("none").length).toBeGreaterThan(0);
    expect(screen.queryByText("has")).toBeNull();
  });

  test("onDateClick の第2引数に cellData のデータが渡る", () => {
    const onClick = vi.fn();
    render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        today: TODAY,
        interactive: true,
        cellData: (date: Date) =>
          date.getDate() === 10 ? "meeting" : undefined,
        onDateClick: onClick,
      },
    });
    const withData = screen.getByRole("button", { name: /September 10, 2026/ });
    fireEvent.click(withData);
    expect(onClick.mock.calls[0]![0]).toBeInstanceOf(Date);
    expect(onClick.mock.calls[0]![1]).toBe("meeting");

    const withoutData = screen.getByRole("button", {
      name: /September 11, 2026/,
    });
    fireEvent.click(withoutData);
    expect(onClick.mock.calls[1]![0]).toBeInstanceOf(Date);
    expect(onClick.mock.calls[1]![1]).toBeUndefined();
  });
});

// ─── InteractiveCalendar ─────────────────────────────────

describe("InteractiveCalendar", () => {
  const props = () => ({
    initialYear: 2026,
    initialMonth: 9,
    today: TODAY,
  });

  test("セルクリックで日付が選択され aria-selected が付く", async () => {
    render(InteractiveCalendar, { props: props() });
    const btn = screen.getByRole("button", { name: /September 10, 2026/ });
    await fireEvent.click(btn);
    expect(btn.closest("td")).toHaveAttribute("aria-selected", "true");
    expect(btn.closest("td")).toHaveClass("is-selected");
  });

  test("セルクリックで onDateClick に cellData のデータが渡る", async () => {
    const onClick = vi.fn();
    render(InteractiveCalendar, {
      props: {
        ...props(),
        cellData: (date: Date) =>
          date.getDate() === 10 ? "meeting" : undefined,
        onDateClick: onClick,
      },
    });
    const btn = screen.getByRole("button", { name: /September 10, 2026/ });
    await fireEvent.click(btn);
    expect(onClick.mock.calls[0]![0]).toBeInstanceOf(Date);
    expect(onClick.mock.calls[0]![1]).toBe("meeting");
  });

  test("renderCell と cellData を InteractiveCalendar 経由で渡せる", async () => {
    render(InteractiveCalendar, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        cellData: (date: Date) => (date.getDate() === 10 ? "★" : undefined),
        renderCell: (
          day: number,
          _date: Date,
          _state: CalendarCellState,
          data?: unknown,
        ) => data ?? String(day),
      },
    });
    const btn = screen.getByRole("button", { name: /September 10, 2026/ });
    expect(btn.textContent).toBe("★");
  });

  test("responsive が InteractiveCalendar 経由で反映される", () => {
    const { container } = render(InteractiveCalendar, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        responsive: true,
      },
    });
    const calendarRoot = container.querySelector(".calendar")!;
    expect(calendarRoot).toHaveClass("calendar-responsive");
  });

  test("ホバーで is-hovered クラスがつき、離脱で消える", async () => {
    const { container } = render(InteractiveCalendar, { props: props() });
    const btn = screen.getByRole("button", { name: /September 10, 2026/ });
    await fireEvent.mouseEnter(btn);
    expect(btn.closest("td")).toHaveClass("is-hovered");
    const calendarRoot = container.querySelector(".calendar")!;
    await fireEvent.mouseLeave(calendarRoot);
    expect(btn.closest("td")).not.toHaveClass("is-hovered");
  });

  test("選択後にホバーすると範囲プレビューが表示される", async () => {
    render(InteractiveCalendar, { props: props() });
    await fireEvent.click(
      screen.getByRole("button", { name: /September 10, 2026/ }),
    );
    await fireEvent.mouseEnter(
      screen.getByRole("button", { name: /September 15, 2026/ }),
    );
    const mid = screen.getByRole("button", { name: /September 12, 2026/ });
    expect(mid.closest("td")).toHaveClass("is-in-range-preview");
    const out = screen.getByRole("button", { name: /September 17, 2026/ });
    expect(out.closest("td")).not.toHaveClass("is-in-range-preview");
  });

  test("選択していない状態ではホバーしてもプレビューは出ない", async () => {
    render(InteractiveCalendar, { props: props() });
    await fireEvent.mouseEnter(
      screen.getByRole("button", { name: /September 10, 2026/ }),
    );
    const mid = screen.getByRole("button", { name: /September 12, 2026/ });
    expect(mid.closest("td")).not.toHaveClass("is-in-range-preview");
  });

  test("逆順ホバー（選択より前の日付）でもプレビュー範囲が正しく出る", async () => {
    render(InteractiveCalendar, { props: props() });
    await fireEvent.click(
      screen.getByRole("button", { name: /September 15, 2026/ }),
    );
    await fireEvent.mouseEnter(
      screen.getByRole("button", { name: /September 10, 2026/ }),
    );
    const mid = screen.getByRole("button", { name: /September 12, 2026/ });
    expect(mid.closest("td")).toHaveClass("is-in-range-preview");
    const out = screen.getByRole("button", { name: /September 17, 2026/ });
    expect(out.closest("td")).not.toHaveClass("is-in-range-preview");
  });

  test("矢印キーでカーソルが移動しフォーカスも追従する", async () => {
    const { container } = render(InteractiveCalendar, { props: props() });
    const btn = screen.getByRole("button", { name: /September 15, 2026/ });
    await fireEvent.keyDown(btn, { key: "ArrowRight" });
    const cursorBtn = container.querySelector('[data-cursor="true"]');
    expect(cursorBtn?.textContent).toBe("16");
  });

  test("Enter キーでも日付が選択される（クリックと同等）", async () => {
    render(InteractiveCalendar, { props: props() });
    const btn = screen.getByRole("button", { name: /September 15, 2026/ });
    btn.focus();
    // jsdom は button の Enter アクティベーションを実装していないため
    // keyDown 後の click で再現する（実ブラウザでは Enter が click を発火する）
    await fireEvent.keyDown(btn, { key: "Enter" });
    await fireEvent.click(btn);
    expect(btn.closest("td")).toHaveAttribute("aria-selected", "true");
  });
});

describe("Calendar isDateDisabled", () => {
  const disabled15 = (d: Date) => d.getDate() === 15;
  const base = () => ({ year: 2026, month: 9, today: TODAY });

  test("disabled セルに is-disabled クラスと aria-disabled が付く", () => {
    const { container } = render(Calendar, {
      props: { ...base(), isDateDisabled: disabled15 },
    });
    const cells = container.querySelectorAll("td.is-disabled");
    expect(cells).toHaveLength(1);
    expect(cells[0]!.textContent).toBe("15");
    expect(cells[0]!.getAttribute("aria-disabled")).toBe("true");
  });

  test("interactive 時は disabled セルの button が disabled になる", () => {
    const { container } = render(Calendar, {
      props: { ...base(), interactive: true, isDateDisabled: disabled15 },
    });
    const btns = [...container.querySelectorAll<HTMLButtonElement>("button")];
    const btn = btns.find((b) => b.textContent === "15")!;
    expect(btn.disabled).toBe(true);
    expect(btn.closest("td")!.classList.contains("is-disabled")).toBe(true);
  });

  test("disabled セルのクリックで onDateClick は呼ばれない", async () => {
    const onClick = vi.fn();
    const { container } = render(Calendar, {
      props: {
        ...base(),
        interactive: true,
        isDateDisabled: disabled15,
        onDateClick: onClick,
      },
    });
    const btn = [
      ...container.querySelectorAll<HTMLButtonElement>("button"),
    ].find((b) => b.textContent === "15")!;
    await fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  test("disabled セルへのホバーで onDateHover は呼ばれない", async () => {
    const onHover = vi.fn();
    const { container } = render(Calendar, {
      props: {
        ...base(),
        interactive: true,
        isDateDisabled: disabled15,
        onDateHover: onHover,
      },
    });
    const btn = [
      ...container.querySelectorAll<HTMLButtonElement>("button"),
    ].find((b) => b.textContent === "15")!;
    await fireEvent.mouseEnter(btn);
    expect(onHover).not.toHaveBeenCalled();
  });
});

// ─── holiday ────────────────────────────────────────────

describe("Calendar holiday", () => {
  const base = () => ({ year: 2026, month: 5, today: TODAY });

  test("祝日・振替休日に is-holiday クラスがつく", () => {
    // 2026-05-03 憲法記念日 / 05-04 みどりの日 / 05-05 こどもの日 /
    // 05-06 は 5/3 が日曜のため振替休日
    const { container } = render(Calendar, { props: base() });
    const cells = container.querySelectorAll("td.is-holiday");
    expect([...cells].map((c) => c.textContent).sort()).toEqual([
      "3",
      "4",
      "5",
      "6",
    ]);
  });

  test("平日は is-holiday クラスがつかない", () => {
    const { container } = render(Calendar, { props: base() });
    expect(container.querySelector("td.is-holiday")?.textContent).not.toBe("8");
  });

  test("holidayLocale を指定するとそのロケールで判定する", () => {
    const { container } = render(Calendar, {
      props: { ...base(), holidayLocale: "en" },
    });
    expect(container.querySelectorAll("td.is-holiday")).toHaveLength(0);
  });
});

describe("InteractiveCalendar isDateDisabled", () => {
  test("矢印キーで disabled セルをスキップしてカーソルが移動する", async () => {
    const { container } = render(InteractiveCalendar, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        // 初期カーソルは今日(15日)。16(水) だけ disabled → 右矢印で 17(木) へ
        isDateDisabled: (d: Date) => d.getDate() === 16,
      },
    });
    const btn = screen.getByRole("button", { name: /September 15, 2026/ });
    btn.focus();
    await fireEvent.keyDown(btn, { key: "ArrowRight" });
    const cursorBtn = container.querySelector('[data-cursor="true"]');
    expect(cursorBtn?.textContent).toBe("17");
  });

  test("today が disabled なら初期カーソルは最初の有効セルに置かれる", () => {
    const { container } = render(InteractiveCalendar, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        isDateDisabled: (d: Date) => d.getDate() === 15,
      },
    });
    const cursorBtn = container.querySelector('[data-cursor="true"]');
    expect(cursorBtn?.textContent).toBe("1");
  });
});

describe("Calendar アクセシビリティ parity", () => {
  test("interactive 時は role=grid 真正面 table に gridcell 役割を持つ", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, interactive: true },
    });
    expect(container.querySelector("table")).toHaveAttribute("role", "grid");
    expect(container.querySelector("td.is-blank")).toHaveAttribute(
      "role",
      "gridcell",
    );
    expect(container.querySelector("td:not(.is-blank)")).toHaveAttribute(
      "role",
      "gridcell",
    );
  });

  test("非 interactive ではネイティブ table セマンティクスのまま", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9 },
    });
    const table = container.querySelector("table")!;
    expect(table).not.toHaveAttribute("role");
    expect(container.querySelector("td")).not.toHaveAttribute("role");
  });

  test("interactive 時は見出しが live region になる（月の読み上げ）", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, interactive: true },
    });
    const heading = container.querySelector("h2")!;
    expect(heading).toHaveAttribute("aria-live", "polite");
    expect(heading).toHaveAttribute("aria-atomic", "true");
  });

  test("非 interactive では見出しが live region ではない", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9 },
    });
    expect(container.querySelector("h2")).not.toHaveAttribute("aria-live");
  });

  test("interactive 時は選択中セルに aria-selected がつく", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        selectedDate: new Date(2026, 8, 15),
      },
    });
    expect(container.querySelector("td.is-selected")).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  test("InteractiveCalendar でも見出しが live region になる", () => {
    const { container } = render(InteractiveCalendar, {
      props: { initialYear: 2026, initialMonth: 9 },
    });
    const heading = container.querySelector("h2")!;
    expect(heading).toHaveTextContent("September 2026");
    expect(heading).toHaveAttribute("aria-live", "polite");
  });

  test("InteractiveCalendar の月名テキストはアクセシブルツリー内で1つだけ", () => {
    const { container } = render(InteractiveCalendar, {
      props: { initialYear: 2026, initialMonth: 9 },
    });
    // 追加した sr-only はキーボード説明のみ。月名を複製しない（二重読み防止）
    const hints = container.querySelectorAll(".calendar-sr-only");
    expect(hints).toHaveLength(1);
    expect(hints[0]).not.toHaveTextContent("September 2026");
    expect(hints[0]).toHaveTextContent("arrow keys");
    const matches = [...container.querySelectorAll("h2, [aria-live]")].filter(
      (el) => el.textContent?.trim() === "September 2026",
    );
    expect(matches).toHaveLength(1);
  });

  test("interactive の table はキーボード説明を aria-describedby で参照する", () => {
    const { container } = render(Calendar, {
      props: { year: 2026, month: 9, interactive: true },
    });
    const table = container.querySelector("table")!;
    const id = table.getAttribute("aria-describedby")!;
    expect(id).toBeTruthy();
    expect(id).not.toBe(table.getAttribute("aria-labelledby"));
    expect(container.querySelector(`[id="${id}"]`)).toHaveTextContent(
      "arrow keys",
    );
  });

  test("cursorDate が無い場合は today のセルが tabindex=0 になる", () => {
    render(Calendar, {
      props: { year: 2026, month: 9, interactive: true, today: TODAY },
    });
    expect(
      screen.getByRole("button", { name: /September 15, 2026/ }),
    ).toHaveAttribute("tabindex", "0");
  });

  test("cursorDate / today が使えない場合は先頭の有効日が tabindex=0 になる", () => {
    render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        interactive: true,
        cursorDate: new Date(2026, 7, 20),
        isDateDisabled: (date: Date) => date.getDate() <= 5,
      },
    });
    expect(
      screen.getByRole("button", { name: /September 6, 2026/ }),
    ).toHaveAttribute("tabindex", "0");
  });

  test("同じ月のカレンダーが複数あっても見出し id が衝突しない", () => {
    // Svelte は $props.id() がコンポーネント単位で採番するため、
    // 同じ年月のカレンダーを2つ並べても id が衝突しない
    const a = render(Calendar, { props: { year: 2026, month: 9 } });
    const b = render(Calendar, { props: { year: 2026, month: 9 } });
    const idA = a.container.querySelector("h2")!.id;
    const idB = b.container.querySelector("h2")!.id;
    expect(idA).toBeTruthy();
    expect(idB).toBeTruthy();
    expect(idA).not.toBe(idB);
  });
});

// ─── 制御モード（year / month）───────────────────────────

describe("useCalendarState 制御モード", () => {
  test("goNext は内部状態を変えず onMonthChange に翌月を通知する", async () => {
    const onMonthChange = vi.fn();
    render(HookHarness, {
      props: { year: 2026, month: 9, today: TODAY, onMonthChange },
    });
    expect(screen.getByTestId("title").textContent).toBe("September 2026");

    await fireEvent.click(screen.getByTestId("next"));

    expect(screen.getByTestId("title").textContent).toBe("September 2026");
    expect(screen.getByTestId("month-change").textContent).toBe("2026-10");
    expect(onMonthChange).toHaveBeenCalledTimes(1);
    expect(onMonthChange).toHaveBeenCalledWith(2026, 10);
  });

  test("goPrev は年をまたぐ場合も正しい年月を通知する", async () => {
    const onMonthChange = vi.fn();
    render(HookHarness, {
      props: { year: 2026, month: 1, today: TODAY, onMonthChange },
    });
    await fireEvent.click(screen.getByTestId("prev"));
    expect(onMonthChange).toHaveBeenCalledWith(2025, 12);
  });

  test("year/month を変更すると表示月が追従する", async () => {
    const result = render(HookHarness, {
      props: { year: 2026, month: 9, today: TODAY },
    });
    expect(screen.getByTestId("title").textContent).toBe("September 2026");

    await result.rerender({ year: 2026, month: 10 });
    expect(screen.getByTestId("title").textContent).toBe("October 2026");
  });

  test("制御モードでは props 変更時に onMonthChange を再通知しない", async () => {
    const onMonthChange = vi.fn();
    const result = render(HookHarness, {
      props: { year: 2026, month: 9, today: TODAY, onMonthChange },
    });
    await result.rerender({ year: 2026, month: 10 });
    expect(onMonthChange).not.toHaveBeenCalled();
  });
});

describe("useCalendarState 制御モードのナビゲーション委譲", () => {
  const cases = [
    ["next-year", 2027, 9],
    ["prev-year", 2025, 9],
    ["goto", 2027, 3],
    ["goto-date", 2025, 1],
  ] as const;

  for (const [testId, year, month] of cases) {
    test(`${testId} は状態を変えず onMonthChange を呼ぶ`, async () => {
      const onMonthChange = vi.fn();
      render(HookHarness, {
        props: { year: 2026, month: 9, today: TODAY, onMonthChange },
      });
      await fireEvent.click(screen.getByTestId(testId));
      expect(screen.getByTestId("title").textContent).toBe("September 2026");
      expect(onMonthChange).toHaveBeenCalledTimes(1);
      expect(onMonthChange).toHaveBeenCalledWith(year, month);
    });
  }

  test("goToday は today の月へ通知する", async () => {
    const onMonthChange = vi.fn();
    render(HookHarness, {
      props: { year: 2030, month: 5, today: TODAY, onMonthChange },
    });
    await fireEvent.click(screen.getByTestId("today"));
    expect(onMonthChange).toHaveBeenCalledWith(2026, 9);
  });
});

// ─── consumer ergonomics ────────────────────────────────

describe("Calendar date / class", () => {
  test("date だけで表示月を指定できる", () => {
    render(Calendar, {
      props: { date: new Date(2026, 8, 15), today: TODAY },
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("date は year/month より優先される", () => {
    render(Calendar, {
      props: {
        date: new Date(2026, 8, 15),
        year: 2025,
        month: 1,
        today: TODAY,
      },
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("class が root に追加される", () => {
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        today: TODAY,
        class: "my-calendar",
      },
    });
    expect(container.firstChild).toHaveClass("calendar");
    expect(container.firstChild).toHaveClass("my-calendar");
  });
});

describe("InteractiveCalendar initialDate / class", () => {
  test("initialDate だけで開始月を指定できる", () => {
    render(InteractiveCalendar, {
      props: { initialDate: new Date(2026, 8, 15), today: TODAY },
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("class が calendar root に追加される", () => {
    const { container } = render(InteractiveCalendar, {
      props: {
        initialYear: 2026,
        initialMonth: 9,
        today: TODAY,
        class: "my-calendar",
      },
    });
    expect(container.querySelector(".calendar")).toHaveClass("my-calendar");
  });
});

// ─── InteractiveCalendar showNavigation ───────────────────

describe("InteractiveCalendar showNavigation", () => {
  const props = { initialYear: 2026, initialMonth: 9, today: TODAY };

  test("既定ではナビゲーションを表示しない", () => {
    const { container } = render(InteractiveCalendar, { props });
    expect(screen.queryByRole("button", { name: "Previous month" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Go to today" })).toBeNull();
    expect(container.querySelector(".calendar-nav")?.textContent?.trim()).toBe(
      "",
    );
  });

  test("前月/翌月/今日ボタンと月年選択が表示される", () => {
    render(InteractiveCalendar, {
      props: { ...props, showNavigation: true },
    });
    expect(screen.getByRole("button", { name: "Previous month" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next month" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Go to today" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Month" })).toHaveValue("9");
    expect(screen.getByRole("combobox", { name: "Year" })).toHaveValue("2026");
  });

  test("前月/翌月ボタンで月が変わり、Today で戻る", async () => {
    render(InteractiveCalendar, {
      props: { ...props, showNavigation: true },
    });
    await fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("October 2026")).toBeTruthy();
    await fireEvent.click(
      screen.getByRole("button", { name: "Previous month" }),
    );
    expect(screen.getByText("September 2026")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    await fireEvent.click(screen.getByRole("button", { name: "Go to today" }));
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("月/年選択で直接ジャンプできる", async () => {
    render(InteractiveCalendar, {
      props: { ...props, showNavigation: true },
    });
    await fireEvent.change(screen.getByRole("combobox", { name: "Month" }), {
      target: { value: "12" },
    });
    expect(screen.getByText("December 2026")).toBeTruthy();
    await fireEvent.change(screen.getByRole("combobox", { name: "Year" }), {
      target: { value: "2027" },
    });
    expect(screen.getByText("December 2027")).toBeTruthy();
  });

  test("月選択要素上のキー操作でカレンダーは移動しない", async () => {
    render(InteractiveCalendar, {
      props: { ...props, showNavigation: true },
    });
    const select = screen.getByRole("combobox", { name: "Month" });
    const event = new KeyboardEvent("keydown", {
      key: "PageDown",
      bubbles: true,
      cancelable: true,
    });
    select.dispatchEvent(event);
    await tick();
    expect(event.defaultPrevented).toBe(false);
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("locale に合わせたラベルになる", () => {
    render(InteractiveCalendar, {
      props: { ...props, locale: "ja", showNavigation: true },
    });
    expect(screen.getByRole("button", { name: "前の月" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "今日へ移動" })).toBeTruthy();
  });
});

// ─── InteractiveCalendar swipeToNavigate ──────────────────

describe("InteractiveCalendar swipeToNavigate", () => {
  const props = { initialYear: 2026, initialMonth: 9, today: TODAY };

  test("有効にすると root に calendar-swipe が付く", () => {
    const { container } = render(InteractiveCalendar, {
      props: { ...props, swipeToNavigate: true },
    });
    expect(container.querySelector(".calendar")).toHaveClass("calendar-swipe");
  });

  test("左スワイプで翌月、右スワイプで前月に移動する", async () => {
    const { container } = render(InteractiveCalendar, {
      props: { ...props, swipeToNavigate: true },
    });
    const root = container.querySelector(".calendar") as HTMLElement;
    await fireEvent.pointerDown(root, {
      clientX: 200,
      clientY: 100,
      pointerId: 1,
    });
    await fireEvent.pointerUp(root, {
      clientX: 100,
      clientY: 100,
      pointerId: 1,
    });
    expect(screen.getByText("October 2026")).toBeTruthy();
    await fireEvent.pointerDown(root, {
      clientX: 100,
      clientY: 100,
      pointerId: 2,
    });
    await fireEvent.pointerUp(root, {
      clientX: 200,
      clientY: 100,
      pointerId: 2,
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("縦スクロールは月移動しない", async () => {
    const { container } = render(InteractiveCalendar, {
      props: { ...props, swipeToNavigate: true },
    });
    const root = container.querySelector(".calendar") as HTMLElement;
    await fireEvent.pointerDown(root, {
      clientX: 100,
      clientY: 100,
      pointerId: 1,
    });
    await fireEvent.pointerUp(root, {
      clientX: 160,
      clientY: 220,
      pointerId: 1,
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("ジェスチャ中に無効化すると月移動しない", async () => {
    const { container, rerender } = render(InteractiveCalendar, {
      props: { ...props, swipeToNavigate: true },
    });
    const root = container.querySelector(".calendar") as HTMLElement;
    await fireEvent.pointerDown(root, {
      clientX: 200,
      clientY: 100,
      pointerId: 1,
    });
    await rerender({ ...props, swipeToNavigate: false });
    await fireEvent.pointerUp(root, {
      clientX: 100,
      clientY: 100,
      pointerId: 1,
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
  });

  test("無効時はスワイプしても月移動しない", async () => {
    const { container } = render(InteractiveCalendar, { props });
    const root = container.querySelector(".calendar") as HTMLElement;
    expect(root).not.toHaveClass("calendar-swipe");
    await fireEvent.pointerDown(root, {
      clientX: 200,
      clientY: 100,
      pointerId: 1,
    });
    await fireEvent.pointerUp(root, {
      clientX: 100,
      clientY: 100,
      pointerId: 1,
    });
    expect(screen.getByText("September 2026")).toBeTruthy();
  });
});

// ─── Calendar colorScheme="auto" ──────────────────────────

describe("Calendar colorScheme auto", () => {
  afterEach(() => vi.unstubAllGlobals());

  const stubDark = (matches: boolean) => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
  };

  test("light では default の配色になる", async () => {
    stubDark(false);
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        today: TODAY,
        colorScheme: "auto",
      },
    });
    await tick();
    const root = container.querySelector(".calendar") as HTMLElement;
    expect(root.style.getPropertyValue("--cal-bg")).toBe("#ffffff");
  });

  test("dark では midnight の配色になる", async () => {
    stubDark(true);
    const { container } = render(Calendar, {
      props: {
        year: 2026,
        month: 9,
        today: TODAY,
        colorScheme: "auto",
      },
    });
    await tick();
    const root = container.querySelector(".calendar") as HTMLElement;
    expect(root.style.getPropertyValue("--cal-bg")).toBe("#0f172a");
  });
});
