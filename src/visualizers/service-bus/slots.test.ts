import { describe, expect, test } from "vitest";
import { slots } from "./slots";
import { DOT_SPACING as S } from "./travel";

describe("Messages held in a box", () => {
  test("each has a place of its own, filling rows from the left", () => {
    expect(slots(["a", "b", "c", "d"], 3, 2)).toMatchObject({
      shown: [
        { item: "a", x: -S, y: 0 },
        { item: "b", x: 0, y: 0 },
        { item: "c", x: S, y: 0 },
        { item: "d", x: -S, y: S },
      ],
      hidden: 0,
    });
  });

  test("when they do not all fit, the last place counts the rest", () => {
    const { shown, hidden, more } = slots(
      ["a", "b", "c", "d", "e", "f", "g"],
      3,
      2
    );

    expect(shown.map((s) => s.item)).toEqual(["a", "b", "c", "d", "e"]);
    expect(hidden).toBe(2);
    expect(more).toEqual({ x: S, y: S });
  });
});
