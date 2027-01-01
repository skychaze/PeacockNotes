export type Mark = '**' | '==';
export type Range = { start: number; end: number };

// Formatting is confined to plain text runs. Never rewrite an attachment token.
export const spans = (text: string) => {
  const parts: { text: string; raw: string; bold: boolean; highlight: boolean }[] = [];
  let offset = 0;
  const plain = (raw: string) => parts.push({ raw, text: raw, bold: false, highlight: false });
  for (const match of text.matchAll(/(\*\*|==)(\S(?:[^\r\n]*?\S)??)\1/g)) {
    if (match.index > offset) plain(text.slice(offset, match.index));
    const inner = match[1] === '**' ? '==' : '**';
    const combined = match[2].length > 4 && match[2].startsWith(inner) && match[2].endsWith(inner) && !match[2].slice(2, -2).includes(inner);
    parts.push({ raw: match[0], text: combined ? match[2].slice(2, -2) : match[2],
      bold: combined || match[1] === '**', highlight: combined || match[1] === '==' });
    offset = match.index + match[0].length;
  }
  if (offset < text.length) plain(text.slice(offset));
  return parts;
};

export function editRange(parts: readonly { text: string; data?: { original: string } }[], range: Range, mark: Mark | '@') {
  let cursor = 0;
  let rawLength = 0;
  for (const part of parts) {
    const end = cursor + part.text.length;
    if (part.data && mark === '@' && range.end >= cursor && range.end <= end) {
      const insert = ' @';
      return { at: rawLength + part.data.original.length, remove: 0, insert, start: end + 2, end: end + 2 };
    }
    if (!part.data && range.start >= cursor && range.end <= end && range.end >= range.start) {
      const a = range.start - cursor;
      const b = range.end - cursor;
      const text = part.text;
      if (mark === '@') {
        // Keep the mention outside paired markers so its stored ID cannot split a style.
        let at = b;
        let offset = 0;
        for (const span of spans(text)) {
          const limit = offset + span.raw.length;
          if ((span.bold || span.highlight) && at > offset && at < limit) at = limit;
          offset = limit;
        }
        const needsSpace = at > 0 ? !/\s/.test(text[at - 1]) : cursor > 0;
        const insert = needsSpace ? ' @' : '@';
        const caret = cursor + at + insert.length;
        return { at: rawLength + at, remove: 0, insert, start: caret, end: caret };
      }
      const selected = text.slice(a,b);
      if (!selected.trim() || /[\r\n]/.test(selected)) return;
      const left = a + selected.length - selected.trimStart().length;
      const right = b - (selected.length - selected.trimEnd().length);
      let pos = 0;
      for (const span of spans(text)) {
        const limit = pos + span.raw.length;
        if (left >= pos && right <= limit) {
          const styled = span.bold || span.highlight;
          const pad = (span.raw.length - span.text.length) / 2;
          if (styled && !((left === pos + pad && right === limit - pad) || (left === pos && right === limit))) return;
          const value = styled ? span.text : text.slice(left,right);
          if (/\*\*|==/.test(value)) return;
          const bold = mark === '**' ? !span.bold : span.bold;
          const highlight = mark === '==' ? !span.highlight : span.highlight;
          const prefix = (bold ? '**' : '') + (highlight ? '==' : '');
          const suffix = (highlight ? '==' : '') + (bold ? '**' : '');
          const from = styled ? pos : left;
          const remove = styled ? span.raw.length : right - left;
          const insert = prefix + value + suffix;
          // Reject ambiguous marker runs if the resulting edit cannot be reversed.
          if (prefix) {
            const next = text.slice(0, from) + insert + text.slice(from + remove);
            let at = 0;
            const valid = spans(next).some(candidate => {
              const matches = at === from && candidate.raw === insert && candidate.text === value;
              at += candidate.raw.length;
              return matches;
            });
            if (!valid) return;
          }
          const start = cursor + from + prefix.length;
          return { at: rawLength + from, remove, insert, start, end: start + value.length };
        }
        pos = limit;
      }
      return;
    }
    rawLength += (part.data?.original ?? part.text).length;
    cursor = end;
  }
  if (mark === '@' && cursor === range.start && range.end === cursor) {
    const insert = cursor ? ' @' : '@';
    return { at: rawLength, remove: 0, insert, start: cursor + insert.length, end: cursor + insert.length };
  }
}
