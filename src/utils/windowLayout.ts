import { ui } from '../theme/ui';

export const libraryWidth = 1200;
export const readingWidth = 840;

// React Native reports window dimensions in density-independent pixels.
export function gridLayout(width: number, type: 'folders' | 'notes', fontScale = 1) {
  const available = Math.max(0, Math.min(width, libraryWidth) - 2 * ui.space.lg);
  const gap = ui.space.md;
  const scaled = width / Math.max(1, fontScale);
  const columns = type === 'folders'
    ? scaled >= 1080 ? 5 : scaled >= 840 ? 4 : scaled >= 500 ? 3 : scaled >= 340 ? 2 : 1
    : scaled >= 1000 ? 3 : scaled >= 520 ? 2 : 1;
  return { columns, cardWidth: Math.max(0, (available - gap * (columns - 1)) / columns) };
}
