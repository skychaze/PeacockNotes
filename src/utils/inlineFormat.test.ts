import { editRange, spans } from './inlineFormat';
const check = (value: boolean, reason: string) => { if (!value) throw Error(reason); };
for (const text of ['x', 'বাংলা লেখা', 'two words', '🌿 field notes', 'a=b']) {
  let raw = text;
  let range = { start: 0, end: text.length };
  for (const mark of ['**', '==', '**', '=='] as const) {
    const edit = editRange([{ text: raw }], range, mark);
    if (!edit) throw Error('lost selection: ' + raw);
    raw = raw.slice(0,edit.at) + edit.insert + raw.slice(edit.at + edit.remove);
    range = edit;
    check(spans(raw)[0].text === text, 'format round trip: ' + raw);
    check(raw.slice(range.start, range.end) === text, 'selection drift');
  }
  check(raw === text, 'toggle left markers');
}
const tag = { text: '@pic', data: { original: '@[pic](file:opaque-id)' } };
const parts = [tag, {text:' hello'}];
check(editRange(parts, {start:5,end:10}, '**')?.at === tag.data.original.length + 1, 'tag offset');
check(!editRange(parts,{start:1,end:6},'=='), 'crossed tag');
check(!editRange([{text:'a\nb'}],{start:0,end:3},'**'), 'crossed line');
check(!editRange([{text:'   '}],{start:0,end:3},'=='), 'empty style');
check(spans('**bold** and ==lit==').map(s=>s.text).join('') === 'bold and lit','adjacent styles');
check(spans('**unfinished')[0].text === '**unfinished','lost incomplete markup');
check(editRange([],{start:0,end:0},'@')?.insert === '@','empty note tagging');

check(spans('**x** and **y**').length === 3, 'separate single-letter bold runs');
check(spans('==a== ==b==')[1].text === ' ', 'single-letter highlights must not merge');
const afterBold = editRange([{ text: '**sunrise**' }], { start: 2, end: 9 }, '@');
check(afterBold?.at === 11 && afterBold.insert === ' @', 'keep new tag outside bold');
const nextTag = editRange(parts, { start: 4, end: 4 }, '@');
check(nextTag?.at === tag.data.original.length && nextTag.insert === ' @', 'separate consecutive tags');
for (const caret of [0, 2, 4]) {
  check(editRange([tag], {start: caret, end: caret}, '@')?.at === tag.data.original.length, 'protect leading tag');
}
check(!editRange([{text:'a*'}],{start:0,end:2},'**'), 'reject ambiguous bold');
check(!editRange([{text:'a='}],{start:0,end:2},'=='), 'reject ambiguous highlight');
check(!spans('**==a== and ==b==**')[0].highlight, 'separate inner highlights are not a combined span');
