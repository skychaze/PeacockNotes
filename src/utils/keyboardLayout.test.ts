import { getKeyboardAwareBottom, getKeyboardOffset } from './keyboardLayout';

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(message);
};

export function testKeyboardAwareBottom() {
  assert(getKeyboardOffset(0, 24) === 0, 'the keyboard offset is zero when the keyboard is hidden');
  assert(getKeyboardOffset(320, 24) === 296, 'the keyboard offset excludes the safe area');
  assert(getKeyboardAwareBottom(22, 0, 24) === 22, 'the base position stays unchanged without a keyboard');
  assert(getKeyboardAwareBottom(10, 320, 24) === 306, 'the overlay clears the keyboard above the safe area');
  assert(getKeyboardAwareBottom(10, 12, 24) === 10, 'a short keyboard inset never moves an overlay below its base');
}

void Promise.resolve(testKeyboardAwareBottom()).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

import { gridLayout } from './windowLayout';
assert(gridLayout(360, 'folders').columns === 2, 'phone grid');
assert(gridLayout(600, 'folders').columns === 3, 'tablet portrait grid');
assert(gridLayout(800, 'notes').columns === 2, 'tablet notes');
assert(gridLayout(1280, 'notes').columns === 3, 'tablet landscape notes');
assert(gridLayout(450, 'notes').columns === 1, 'narrow split window');
assert(gridLayout(600, 'notes', 1.5).columns === 1, 'large system text');
for (const width of [280,320,360,599,600,720,800,960,1024,1280,1600]) {
  for (const kind of ['notes', 'folders'] as const) {
    const { cardWidth, columns } = gridLayout(width, kind);
    assert(cardWidth * columns + 12 * (columns - 1) + 32 <= Math.min(width, 1200) + 0.01, 'grid overflow');
  }
}
assert(gridLayout(533, 'notes').columns === 2, 'compact tablet notes');
