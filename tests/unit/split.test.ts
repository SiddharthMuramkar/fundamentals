import { describe, expect, it } from "vitest";
import { SPLIT_DEFAULT, SPLIT_MAX, SPLIT_MIN, clampSplit, splitAfterKey, splitFromPointer } from "@/lib/lesson-screen/split";

describe("Lesson screen split (Tutor share of the width, %)", () => {
  it("defaults to 50/50 within 35–65", () => {
    expect([SPLIT_MIN, SPLIT_DEFAULT, SPLIT_MAX]).toEqual([35, 50, 65]);
  });

  it("clamps to 35–65", () => {
    expect(clampSplit(10)).toBe(35);
    expect(clampSplit(90)).toBe(65);
    expect(clampSplit(42)).toBe(42);
  });

  it("maps a pointer x within the split container to a clamped percentage", () => {
    expect(splitFromPointer(600, { left: 100, width: 1000 })).toBe(50);
    expect(splitFromPointer(150, { left: 100, width: 1000 })).toBe(35);
    expect(splitFromPointer(1050, { left: 100, width: 1000 })).toBe(65);
  });

  it("moves with arrow keys and jumps with Home/End/PageUp/PageDown; other keys are ignored", () => {
    expect(splitAfterKey(50, "ArrowRight")).toBe(52);
    expect(splitAfterKey(50, "ArrowLeft")).toBe(48);
    expect(splitAfterKey(64, "ArrowRight")).toBe(65);
    expect(splitAfterKey(50, "PageUp")).toBe(60);
    expect(splitAfterKey(50, "PageDown")).toBe(40);
    expect(splitAfterKey(50, "Home")).toBe(35);
    expect(splitAfterKey(50, "End")).toBe(65);
    expect(splitAfterKey(50, "Enter")).toBeNull();
  });
});
