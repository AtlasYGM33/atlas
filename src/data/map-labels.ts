export type MapLabel = {
  id: string;
  text: string;
  x: number;
  y: number;
};

/** Keep the highest-priority labels and suppress nearby labels at this scale. */
export function nonOverlappingLabels<T extends MapLabel>(
  labels: T[],
  fontSize: number,
  priorityIds: string[] = [],
): T[] {
  const priority = new Map(priorityIds.map((id, index) => [id, index]));
  const sorted = [...labels].sort((a, b) => {
    const aPriority = priority.get(a.id) ?? priorityIds.length;
    const bPriority = priority.get(b.id) ?? priorityIds.length;
    return aPriority - bPriority || a.text.localeCompare(b.text);
  });
  const accepted: T[] = [];

  for (const label of sorted) {
    const width = Math.max(fontSize * 2, label.text.length * fontSize * 0.58);
    const overlaps = accepted.some((other) => {
      const otherWidth = Math.max(fontSize * 2, other.text.length * fontSize * 0.58);
      return (
        Math.abs(label.x - other.x) < (width + otherWidth) / 2 + fontSize * 0.45 &&
        Math.abs(label.y - other.y) < fontSize * 1.5
      );
    });
    if (!overlaps) accepted.push(label);
  }

  return accepted;
}
