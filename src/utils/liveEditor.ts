import {
  parseAttachmentText,
  encodeAttachmentReference,
  type AttachmentReference,
} from './attachmentReferences';
import { spans, wrapRun, type Range } from './inlineFormat';

type Run = { text: string; mask: number; reference?: AttachmentReference };
export function decode(value: string): Run[] {
  return parseAttachmentText(value).flatMap<Run>((part) =>
    part.reference
      ? [{ ...part, mask: 0 }]
      : spans(part.text).map((s) => ({
          text: s.text,
          mask: +s.bold | (s.italic ? 2 : 0) | (s.underline ? 4 : 0) | (s.highlight ? 8 : 0),
        })),
  );
}
export function encode(runs: Run[], formatted = true) {
  let out = '',
    pending = '',
    style = 0;
  const flush = () => {
    if (pending) out += formatted ? wrapRun(pending, style) : pending;
    pending = '';
  };
  for (const r of runs) {
    if (r.reference) {
      flush();
      out += encodeAttachmentReference(r.reference);
    } else {
      if (style !== r.mask) flush();
      style = r.mask;
      pending += r.text;
    }
  }
  flush();
  return out;
}
function slice(runs: Run[], start: number, end = Infinity) {
  let pos = 0;
  const result: Run[] = [];
  for (const r of runs) {
    const a = Math.max(0, start - pos),
      b = Math.min(end - pos, r.text.length);
    if (b > a) result.push(a === 0 && b === r.text.length ? r : { text: r.text.slice(a, b), mask: r.mask });
    pos += r.text.length;
    if (pos >= end) break;
  }
  return result;
}
export function styleAt(runs: Run[], { start, end }: Range) {
  const selected = slice(runs, start === end ? Math.max(0, start - 1) : start, end || 1).filter(
    (r) => !r.reference,
  );
  return selected.length ? selected.reduce((m, r) => m & r.mask, 15) : 0;
}
export function format(runs: Run[], range: Range, bit: number) {
  const { start, end } = range;
  // Split only text, keeping attachment identities atomic even at selection edges.
  const clear = styleAt(runs, range) & bit;
  let pos = 0;
  return encode(
    runs.flatMap((r) => {
      const a = Math.max(0, start - pos),
        b = Math.min(r.text.length, end - pos);
      pos += r.text.length;
      if (r.reference || b <= a) return [r];
      return [
        ...slice([r], 0, a),
        { text: r.text.slice(a, b), mask: clear ? r.mask & ~bit : r.mask | bit },
        ...slice([r], b),
      ];
    }),
  );
}
export function change(runs: Run[], next: string, mask: number, caret: number) {
  const before = runs.map((r) => r.text).join('');
  const parts = parseAttachmentText(next).map((p) => ({ ...p, mask: p.reference ? 0 : mask }));
  const after = parts.map((r) => r.text).join('');
  let a = 0,
    b = before.length,
    c = after.length;
  while (a < caret && a < b && a < c && before[a] === after[a]) a++;
  while (b > a && c > a && before[b - 1] === after[c - 1]) {
    b--;
    c--;
  }
  while (a < b && a < c && before[a] === after[a]) a++;
  // Reapply styles to the new text, taking all tag identities from the mentions editor.
  const styled = [...slice(runs, 0, a), ...slice(parts, a, c), ...slice(runs, b)];
  let pos = 0;
  const output: Run[] = [];
  for (const part of parts) {
    const end = pos + part.text.length;
    if (part.reference) output.push(part);
    else for (const r of slice(styled, pos, end)) output.push({ text: r.text, mask: r.mask });
    pos = end;
  }
  return encode(output);
}

// Android reports UTF-16 offsets in the visible text, without stored IDs.
export function tagAt(runs: Run[], caret: number, edge: 'inside' | 'end') {
  let end = 0;
  for (const run of runs) {
    const start = end;
    end += run.text.length;
    if (run.reference && (edge === 'end' ? caret === end : start <= caret && caret < end)) {
      return { start, end, reference: run.reference };
    }
  }
}

export function deleteTag(runs: Run[], range: Range, nativeText?: string) {
  if (range.start !== range.end) return;
  const tag = tagAt(runs, range.end, 'end');
  if (!tag) return;
  // Only intercept a backward deletion, never typing, paste or forward delete.
  if (nativeText !== undefined) {
    const text = runs.map(run => run.text).join('');
    const removed = text.length - nativeText.length;
    if (removed < 1 || removed > tag.end - tag.start ||
        nativeText !== text.slice(0, tag.end - removed) + text.slice(tag.end)) return;
  }
  return {
    value: encode([...slice(runs, 0, tag.start), ...slice(runs, tag.end)]),
    caret: tag.start,
  };
}
