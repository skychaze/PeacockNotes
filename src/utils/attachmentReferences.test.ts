import {
  attachmentPreview,
  attachmentTextForSharing,
  attachmentTokenPattern,
  encodeAttachmentReference,
  filterAttachmentTags,
  listAttachmentTags,
  parseAttachmentTagId,
  parseAttachmentText,
  resolveAttachment,
  rewriteAttachmentReferences,
} from './attachmentReferences';
import type { NoteFileDraft } from '../types/models';

const assert = (condition: boolean, message: string) => {
  if (!condition) throw new Error(message);
};

const id = '12345678-1234-4123-8123-123456789abc';
const otherId = '87654321-4321-4321-8321-cba987654321';
const name = 'Lecture [1] (draft) বাংলা.pdf';

export function runAttachmentReferenceTests() {
  const token = encodeAttachmentReference({ kind: 'file', id, name });
  assert(
    token === `@[Lecture%20%5B1%5D%20(draft)%20%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE.pdf](file:${id})`,
    'names are escaped, identities remain portable',
  );
  const longToken = encodeAttachmentReference({ kind: 'file', id, name: 'বাংলা'.repeat(20) });
  assert(attachmentPreview(longToken.slice(0, 480), 480) === '…', 'hide a truncated encoded name');
  assert(attachmentPreview(token.slice(0, -4), token.length - 4) === '…', 'hide a partial UUID');
  assert(attachmentPreview(token, token.length) === '@' + name, 'keep a complete token at the limit');
  assert(attachmentPreview('ordinary @[text', 480) === 'ordinary @[text', 'preserve ordinary prose');
  assert(attachmentTokenPattern.test(token), 'stored tokens match the mentions pattern');
  assert(!attachmentTokenPattern.test('@[x](file:not-a-uuid)'), 'only UUIDv4 tokens count');

  const content = `Before ${token}\nafter @ordinary person@example.com`;
  const parts = parseAttachmentText(content);
  assert(parts.length === 3, 'inline token splits text without losing surrounding lines');
  assert(parts[1].reference?.id === id && parts[1].reference?.name === name, 'identity and Unicode name round-trip');
  assert(
    attachmentTextForSharing(content) === `Before @${name}\nafter @ordinary person@example.com`,
    'sharing text drops internal identity',
  );
  assert(
    attachmentTextForSharing('ordinary @text\nand email@host.com') === 'ordinary @text\nand email@host.com',
    'ordinary text is unchanged',
  );
  assert(parseAttachmentText('').length === 0, 'empty text is empty');
  assert(
    parseAttachmentText(`${token}${encodeAttachmentReference({ kind: 'audio', id: otherId, name: 'Recording' })}`).length === 2,
    'adjacent file and audio references parse',
  );
  assert(parseAttachmentText('@[bad%ZZ](file:not-a-uuid)')[0].reference === undefined, 'malformed tokens stay literal');

  const files: NoteFileDraft[] = [
    { portableId: id, uri: 'file:///files/a.pdf', displayName: 'Physics notes.pdf', mimeType: 'application/pdf' },
    { portableId: otherId, uri: 'file:///files/b.png', displayName: 'Diagram.png', mimeType: 'image/png' },
  ];
  const catalog = {
    audioGroups: [
      {
        groupId: 'audio_1',
        displayName: 'Lecture audio',
        segments: [
          { portableId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
          { portableId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' },
        ],
      },
    ],
    files,
  };
  const tags = listAttachmentTags(catalog);
  assert(tags.length === 3, 'one tag per audio group plus one per file');
  assert(
    tags[0].kind === 'audio' && tags[0].id === 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' && tags[0].segmentCount === 2,
    'audio tags reference the first segment of their group',
  );
  assert(filterAttachmentTags(tags, 'photo diagram')[0]?.id === otherId, 'image alias and name');
  assert(filterAttachmentTags(tags, 'ছবি').length === 1, 'Bengali image filter');
  assert(filterAttachmentTags(tags, 'voice')[0]?.kind === 'audio', 'voice filter');
  assert(filterAttachmentTags(tags, 'lect').length === 1, 'keyword filtering is case-insensitive');
  assert(filterAttachmentTags(tags, '  ').length === 3, 'a bare trigger lists every attachment');
  assert(filterAttachmentTags(tags, 'missing').length === 0, 'unmatched keywords hide every tag');
  assert(listAttachmentTags({ audioGroups: [{ groupId: 'g', displayName: 'x', segments: [] }], files: [] }).length === 0, 'a group without identity is not taggable');

  const byIdentity = resolveAttachment({ kind: 'file', id: otherId, name: 'stale name' }, catalog);
  assert(byIdentity?.displayName === 'Diagram.png', 'identity wins over a stale stored name');
  const byName = resolveAttachment({ kind: 'file', id: id.replace(/^1234/, '9999'), name: 'Physics notes.pdf' }, catalog);
  assert(byName?.displayName === 'Physics notes.pdf', 'a unique name resolves recovered attachment identities');
  const ambiguous = resolveAttachment({ kind: 'audio', id: otherId, name: 'Lecture audio' }, catalog);
  assert(ambiguous?.kind === 'audio' && ambiguous.groupId === 'audio_1', 'audio names resolve to their group');
  const missing = resolveAttachment(
    { kind: 'file', id: '00000000-0000-4000-8000-000000000000', name: 'Deleted.pdf' },
    catalog,
  );
  assert(missing === undefined, 'unknown references stay unresolved');

  const audioTagId = parseAttachmentTagId('audio:12345678-1234-4123-8123-123456789abc');
  assert(audioTagId?.kind === 'audio' && audioTagId?.id === id, 'suggestion ids split into kind and identity');
  assert(parseAttachmentTagId('file:not-an-identity') === null, 'malformed suggestion ids are rejected');
  assert(parseAttachmentTagId('unknown:12345678-1234-4123-8123-123456789abc') === null, 'unknown suggestion kinds are rejected');

  const renamed = rewriteAttachmentReferences(
    `Audio ${encodeAttachmentReference({ kind: 'audio', id, name: 'Old name' })} and file ${token} remain.`,
    (reference) => (reference.kind === 'audio' && reference.id === id
      ? encodeAttachmentReference({ ...reference, name: 'New name' })
      : undefined),
  );
  assert(
    renamed.includes(`@[New%20name](audio:${id})`) && !renamed.includes('(audio:' + id + ')@'),
    'matched tokens keep identity and take the new name',
  );
  assert(renamed.includes(token), 'declined tokens stay byte-for-byte identical');

  const unlinked = rewriteAttachmentReferences(`Keep ${token} but drop ${token.replace(id, otherId)}`, (reference) =>
    reference.id === id ? reference.name : undefined,
  );
  assert(
    unlinked === `Keep ${name} but drop ${token.replace(id, otherId)}`,
    'unlinking replaces only the matching token with its stored name',
  );
  assert(
    rewriteAttachmentReferences('no tokens here', () => 'unused') === 'no tokens here',
    'text without tokens is untouched',
  );
}

void Promise.resolve(runAttachmentReferenceTests()).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

assert(attachmentTextForSharing('The **quick** brown ==fox==') === 'The quick brown fox', 'search and share visible text');
const encoded = encodeAttachmentReference({kind: 'file', id, name: 'My Report.pdf'});
for (let i = encoded.indexOf(']') + 1; i < encoded.length; i++) {
  assert(attachmentPreview(encoded.slice(0, i), i) === '…', 'hide truncated attachment metadata');
}

import { getFileExtension, getFileIcon, getFileMimeType } from './fileFormat';
for (const ext of ['mp4', 'mov', 'webm', 'mkv', 'avi', '3gp', 'm4v']) {
  const mime = getFileMimeType(ext);
  assert(getFileExtension(mime, null, null) === ext, 'video extension ' + ext);
  assert(getFileIcon(mime) === 'video-outline', 'video icon ' + ext);
}

import { importDuration, importProgress } from './importProgress';
assert(importProgress(25, 100, 10000, 0).remaining === 30, 'estimate from transfer rate');
assert(importProgress(25, 100, 10000, 3500).remaining === null, 'hide stalled ETA');
assert(importProgress(0, 100, 1500, 0).remaining === null, 'waiting for provider');
assert(importProgress(100, 100, 2000, 0).percent === 99, 'wait for copy confirmation');
assert(importProgress(500, undefined, 2000, 0).percent === null, 'unknown total');
assert(importDuration(125) === '2:05', 'duration display');
