export const retainVisibleSelection = (
  selected: ReadonlySet<number>,
  notes: readonly { id: number }[],
): ReadonlySet<number> => {
  if (!selected.size) return selected;
  const visible = new Set<number>();
  for (const { id } of notes) {
    if (selected.has(id)) visible.add(id);
  }
  return visible.size === selected.size ? selected : visible;
};
