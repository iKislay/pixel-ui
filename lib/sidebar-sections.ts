export type Forced = Record<string, boolean>;

// the section scrolling moves to next, passing over any the visitor collapsed by hand
export function stepSection(ids: string[], from: string, direction: 1 | -1, forced: Forced) {
  const start = ids.indexOf(from);
  const ahead = direction === 1 ? ids.slice(start + 1) : ids.slice(0, start).reverse();
  return ahead.find((id) => forced[id] !== false);
}
