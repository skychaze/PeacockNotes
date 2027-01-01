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

import { change, decode, encode, format, styleAt } from './liveEditor';
import { attachmentTextForSharing, encodeAttachmentReference } from './attachmentReferences';

const ref = encodeAttachmentReference({kind:'file',id:'12345678-1234-4234-9234-123456789012',name:'Map 📍'});
for(let mask=0;mask<16;mask++) {
  const first = change([], 'বাংলা 🌿 ', mask, 0);
  const next = change(decode(first), 'বাংলা 🌿 plain', 0, 'বাংলা 🌿 '.length);
  check(decode(next)[0].mask === mask && decode(next).at(-1)?.mask===0,'typing toggle');
  const tagged = change(decode(next),encode(decode(next),false)+' '+ref,mask,100);
  const selected = format(decode(tagged),{start:1,end:100},8);
  check(selected.includes(ref),'tag lost after formatting');
  check(attachmentTextForSharing(selected)==='বাংলা 🌿 plain @Map 📍','sharing leaked markers');
  check(encode(decode(selected))===selected,'unstable after reopen');
}
const combined = format(decode('**hello**'),{start:1,end:4},8);
check(styleAt(decode(combined),{start:1,end:4})===9,'partial highlight over legacy bold');
check(attachmentTextForSharing(change([], '**literal** ==text==',0,0))==='**literal** ==text==','literal punctuation');

import { tagAt, deleteTag } from './liveEditor';
const taggedRuns = decode('**Hi** ' + ref + ' ==there==');
const end = 'Hi @Map 📍'.length;
const cursor = {start:end, end};
check(tagAt(taggedRuns, 4, 'inside')?.reference.name === 'Map 📍', 'tap a tag');
check(!tagAt(taggedRuns, end, 'inside'), 'end caret must remain editable');
const removed = deleteTag(taggedRuns, cursor, 'Hi @Map  there');
check(removed?.caret === 3 && attachmentTextForSharing(removed.value) === 'Hi  there', 'atomic backspace');
check(!!removed && decode(removed.value)[0].mask === 1 && decode(removed.value).at(-1)?.mask === 8, 'neighbor styles');
check(!deleteTag(taggedRuns, cursor, 'Hi @Map 📍x there'), 'typing next to tag');
check(!deleteTag(taggedRuns, {start:2,end}), 'preserve selection edits');
check(deleteTag(decode(ref+ref), {start:7,end:7})?.value === ref, 'adjacent tags');
