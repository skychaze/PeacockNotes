import { retainVisibleSelection } from './noteSelection';

const selected = new Set([2, 3]);
const filtered = retainVisibleSelection(selected, [{ id: 3 }, { id: 4 }]);
if (filtered.size !== 1 || !filtered.has(3)) throw new Error('Only visible selections should remain');
if (retainVisibleSelection(selected, []).size) throw new Error('Empty results must clear selection');
if (retainVisibleSelection(selected, [{ id: 3 }, { id: 2 }]) !== selected) {
  throw new Error('Sorting should preserve selection');
}
