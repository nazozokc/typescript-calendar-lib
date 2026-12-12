import { describe, expect, test } from "vitest";
import { createSwipeTracker, getSwipeDirection } from "./swipe.ts";

describe("getSwipeDirection", () => {
  test("左スワイプは翌月", () => {
    expect(getSwipeDirection({ x: 200, y: 100 }, { x: 100, y: 100 })).toBe(
      "next",
    );
  });

  test("右スワイプは前月", () => {
    expect(getSwipeDirection({ x: 100, y: 100 }, { x: 200, y: 100 })).toBe(
      "prev",
    );
  });

  test("閾値未満の移動は無視する", () => {
    expect(
      getSwipeDirection({ x: 100, y: 100 }, { x: 140, y: 100 }),
    ).toBeNull();
  });

  test("縦移動が支配的な場合はスクロールとして無視する", () => {
    expect(
      getSwipeDirection({ x: 100, y: 100 }, { x: 160, y: 200 }),
    ).toBeNull();
  });

  test("閾値を明示して上書きできる", () => {
    expect(getSwipeDirection({ x: 100, y: 100 }, { x: 140, y: 100 }, 30)).toBe(
      "prev",
    );
  });
});

describe("createSwipeTracker", () => {
  test("押下から離すまでを追跡する", () => {
    const tracker = createSwipeTracker();
    tracker.start({ x: 200, y: 100 }, 1);
    expect(tracker.end({ x: 100, y: 100 }, 1)).toBe("next");
  });

  test("pointerId が違う場合は無視する", () => {
    const tracker = createSwipeTracker();
    tracker.start({ x: 200, y: 100 }, 1);
    expect(tracker.end({ x: 100, y: 100 }, 2)).toBeNull();
  });

  test("start せずに end しても null", () => {
    expect(createSwipeTracker().end({ x: 0, y: 0 }, 1)).toBeNull();
  });

  test("end すると追跡状態がリセットされる", () => {
    const tracker = createSwipeTracker();
    tracker.start({ x: 200, y: 100 }, 1);
    tracker.end({ x: 100, y: 100 }, 1);
    expect(tracker.end({ x: 100, y: 100 }, 1)).toBeNull();
  });

  test("cancel 後は判定しない", () => {
    const tracker = createSwipeTracker();
    tracker.start({ x: 200, y: 100 }, 1);
    tracker.cancel();
    expect(tracker.end({ x: 100, y: 100 }, 1)).toBeNull();
  });
});
