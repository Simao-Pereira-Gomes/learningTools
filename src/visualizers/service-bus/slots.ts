import { DOT_SPACING } from "./travel";

/**
 * Places for the Messages a box holds, in centred rows, relative to the middle of
 * the first. Those beyond the last place are counted there instead.
 */
export function slots<T>(
  items: T[],
  perRow: number,
  rows: number,
  rowSpacing = DOT_SPACING
) {
  const capacity = perRow * rows;
  const fits = items.length <= capacity ? items.length : capacity - 1;
  const place = (index: number) => ({
    x: ((index % perRow) - (perRow - 1) / 2) * DOT_SPACING,
    y: Math.floor(index / perRow) * rowSpacing,
  });
  return {
    shown: items
      .slice(0, fits)
      .map((item, index) => ({ item, ...place(index) })),
    hidden: items.length - fits,
    more: place(fits),
  };
}
