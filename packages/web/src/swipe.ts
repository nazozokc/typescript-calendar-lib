// ─── スワイプ方向の判定 ────────────────────────────────────
// 水平方向の移動が十分大きく、縦スクロールより支配的なときだけ月移動とみなす。

export interface SwipePoint {
  x: number;
  y: number;
}

/**
 * スワイプの方向を返す。
 *
 * - 左へスワイプ → "next"（翌月）
 * - 右へスワイプ → "prev"（前月）
 * - 閾値未満、または縦移動が支配的 → null（タップ or スクロール）
 */
export function getSwipeDirection(
  start: SwipePoint,
  end: SwipePoint,
  threshold = 50,
): "prev" | "next" | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < threshold) return null;
  if (Math.abs(dx) <= Math.abs(dy) * 1.5) return null;
  return dx < 0 ? "next" : "prev";
}

/** ポインタの押下から離すまでを追跡するスワイプ判定器 */
export interface SwipeTracker {
  /** pointerdown の座標を記録する */
  start(point: SwipePoint, pointerId: number): void;
  /**
   * pointerup の座標で方向を判定する。押下が無い・pointerId が違う・
   * 閾値未満なら null。呼ぶと追跡状態はリセットされる。
   */
  end(point: SwipePoint, pointerId: number): "prev" | "next" | null;
  /** pointercancel などで追跡を破棄する */
  cancel(): void;
}

/**
 * スワイプ判定の状態機械を生成する。
 *
 * React / Svelte のどちらでも同じ手順（pointerdown で start、pointerup で end）
 * になるよう、フレームワーク非依存の形で持つ。
 */
export function createSwipeTracker(threshold = 50): SwipeTracker {
  let start: (SwipePoint & { pointerId: number }) | null = null;
  return {
    start(point, pointerId) {
      start = { x: point.x, y: point.y, pointerId };
    },
    end(point, pointerId) {
      const from = start;
      start = null;
      if (from === null || from.pointerId !== pointerId) return null;
      return getSwipeDirection(from, point, threshold);
    },
    cancel() {
      start = null;
    },
  };
}
