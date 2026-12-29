import test from 'node:test';
import assert from 'node:assert/strict';
import { createBlankMarathiBiodata, createSampleMarathiBiodata } from '../data/biodataTemplates';
import {
  BIODATA_DRAFT_FILE_FORMAT,
  buildDraftRecord,
  deleteDraftById,
  extractDraftPhone,
  extractDraftTitle,
  filterDrafts,
  formatDraftTimestamp,
  makeDraftFileName,
  parseDraftFile,
  prepareDraftDataForLocalStorage,
  serializeDraftFile,
  upsertDraft,
} from './biodataDrafts';

test('extractDraftTitle and extractDraftPhone pull candidate details accurately', () => {
  const groom = createSampleMarathiBiodata('groom');
  const title = extractDraftTitle(groom);
  assert.ok(title.length > 0 && !title.startsWith('चि.'));
  const phone = extractDraftPhone(groom);
  assert.match(phone, /^\d{10}$/);

  const blank = createBlankMarathiBiodata();
  assert.equal(extractDraftTitle(blank), 'विवाह बायोडाटा ड्राफ्ट');
  assert.equal(extractDraftPhone(blank), '');
});

test('upsertDraft keeps newest first, replaces matching id, and caps list length', () => {
  const groom = createSampleMarathiBiodata('groom');
  const bride = createSampleMarathiBiodata('bride');

  const d1 = buildDraftRecord({
    id: 'a',
    name: 'रोहन पाटील',
    templateId: 'wd-maroon-ganesh-velvet',
    customPrimary: null,
    data: groom,
    now: 1000,
  });
  const d2 = buildDraftRecord({
    id: 'b',
    name: 'प्रिया देशमुख',
    templateId: 'wd-ivory-floral-ganesh',
    customPrimary: null,
    data: bride,
    now: 2000,
  });

  let list = upsertDraft([], d1);
  list = upsertDraft(list, d2);
  assert.deepEqual(
    list.map((d) => d.id),
    ['b', 'a']
  );

  // Updating 'a' brings it to the top and keeps createdAt
  const d1Updated = buildDraftRecord({
    id: 'a',
    name: 'रोहन आर. पाटील',
    templateId: 'wd-black-gold-mandala',
    customPrimary: null,
    data: groom,
    existingCreatedAt: d1.createdAt,
    now: 3000,
  });
  list = upsertDraft(list, d1Updated, 2);
  assert.deepEqual(
    list.map((d) => d.id),
    ['a', 'b']
  );
  assert.equal(list[0].createdAt, 1000);
  assert.equal(list[0].name, 'रोहन आर. पाटील');

  // Capping at 2 drops oldest
  const d3 = buildDraftRecord({
    id: 'c',
    name: 'सागर कुलकर्णी',
    templateId: 'wd-royal-navy-chandelier',
    customPrimary: null,
    data: groom,
    now: 4000,
  });
  list = upsertDraft(list, d3, 2);
  assert.deepEqual(
    list.map((d) => d.id),
    ['c', 'a']
  );

  list = deleteDraftById(list, 'c');
  assert.deepEqual(
    list.map((d) => d.id),
    ['a']
  );
});

test('filterDrafts matches Marathi name, phone digits, and field text', () => {
  const groom = createSampleMarathiBiodata('groom');
  const bride = createSampleMarathiBiodata('bride');
  const d1 = buildDraftRecord({
    id: 'a',
    name: 'रोहन पाटील',
    templateId: 'wd-maroon-ganesh-velvet',
    customPrimary: null,
    data: groom,
    now: 1000,
  });
  const d2 = buildDraftRecord({
    id: 'b',
    name: 'प्रिया देशमुख',
    templateId: 'wd-ivory-floral-ganesh',
    customPrimary: null,
    data: bride,
    now: 2000,
  });
  const list = [d2, d1];

  assert.equal(filterDrafts(list, 'प्रिया').length, 1);
  assert.equal(filterDrafts(list, 'प्रिया')[0].id, 'b');
  if (d1.phone) {
    assert.equal(filterDrafts(list, d1.phone.slice(-5))[0].id, 'a');
  }
  assert.ok(filterDrafts(list, '९८२२०').some((d) => d.id === 'a'));
  assert.equal(filterDrafts(list, '').length, 2);
  assert.equal(filterDrafts(list, 'nonexistent-xyz').length, 0);
});

test('serializeDraftFile and parseDraftFile round-trip including photo and reject invalid JSON', () => {
  const sample = createSampleMarathiBiodata('groom');
  sample.photoDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
  const record = buildDraftRecord({
    id: 'draft_roundtrip',
    name: 'रोहन पाटील',
    templateId: 'wd-split-maroon-cream',
    customPrimary: '#FFE066',
    data: sample,
    now: 5000,
  });

  const raw = serializeDraftFile(record);
  const parsedPayload = JSON.parse(raw) as { format: string };
  assert.equal(parsedPayload.format, BIODATA_DRAFT_FILE_FORMAT);

  const restored = parseDraftFile(raw);
  assert.ok(restored);
  assert.equal(restored.id, 'draft_roundtrip');
  assert.equal(restored.templateId, 'wd-split-maroon-cream');
  assert.equal(restored.customPrimary, '#FFE066');
  assert.equal(restored.data.photoDataUrl, sample.photoDataUrl);

  assert.equal(parseDraftFile('{not json'), null);
  assert.equal(parseDraftFile('{"hello":"world"}'), null);
});

test('prepareDraftDataForLocalStorage strips oversized photos cleanly', () => {
  const sample = createSampleMarathiBiodata('groom');
  sample.photoDataUrl = 'x'.repeat(1000);
  const small = prepareDraftDataForLocalStorage(sample, 2000);
  assert.equal(small.photoOmitted, false);
  assert.equal(small.data.photoDataUrl, sample.photoDataUrl);

  const large = prepareDraftDataForLocalStorage(sample, 500);
  assert.equal(large.photoOmitted, true);
  assert.equal(large.data.photoDataUrl, null);
});

test('formatDraftTimestamp and makeDraftFileName behave nicely', () => {
  assert.equal(formatDraftTimestamp(10_000, true, 15_000), 'आत्ताच');
  assert.equal(formatDraftTimestamp(10_000, false, 15_000), 'Just now');
  assert.equal(formatDraftTimestamp(0, true, 5 * 60_000), '5 मि. पूर्वी');
  assert.equal(makeDraftFileName('रोहन पाटील / पुणे'), 'रोहन_पाटील_पुणे_draft.json');
});
