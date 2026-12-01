/** Tutor pane share of the desktop Lesson screen width, in percent. */
export const SPLIT_MIN = 35;
export const SPLIT_MAX = 65;
export const SPLIT_DEFAULT = 50;
const ARROW_STEP = 2;
const PAGE_STEP = 10;

export function clampSplit(pct: number): number {
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, pct));
}

export function splitFromPointer(clientX: number, box: { left: number; width: number }): number {
  return clampSplit(((clientX - box.left) / box.width) * 100);
}

/** New split after a key on the split handle, or null when the key does nothing. */
export function splitAfterKey(pct: number, key: string): number | null {
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return clampSplit(pct + ARROW_STEP);
    case "ArrowLeft":
    case "ArrowDown":
      return clampSplit(pct - ARROW_STEP);
    case "PageUp":
      return clampSplit(pct + PAGE_STEP);
    case "PageDown":
      return clampSplit(pct - PAGE_STEP);
    case "Home":
      return SPLIT_MIN;
    case "End":
      return SPLIT_MAX;
    default:
      return null;
  }
}
