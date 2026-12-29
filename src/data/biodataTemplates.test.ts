import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIODATA_FONTS,
  BIODATA_TEMPLATES,
  BIODATA_TEMPLATE_CATEGORIES,
  calculateBiodataCompleteness,
  createBlankMarathiBiodata,
  createSampleMarathiBiodata,
  filterBiodataTemplates,
  getBiodataFontOption,
  getBiodataHeadingFamily,
  getBiodataLayoutMode,
  isIllustratedTemplate,
} from './biodataTemplates';

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function isValidColor(value: string | undefined): boolean {
  if (!value) return true;
  if (HEX_COLOR_RE.test(value)) return true;
  return value.startsWith('rgba(') || value.startsWith('rgb(');
}

test('BIODATA_TEMPLATES has 24 unique templates (8 HD + 16 classic) with removed templates absent', () => {
  assert.equal(BIODATA_TEMPLATES.length, 24);
  const ids = new Set(BIODATA_TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, BIODATA_TEMPLATES.length, 'Template IDs must be unique');

  const removedIds = [
    'wd-maroon-ganesh-velvet',
    'wd-ivory-floral-ganesh',
    'wd-yeola-paithani-gold',
    'wd-black-gold-mandala',
    'wd-split-maroon-cream',
    'wd-split-emerald-ivory',
    'wd-royal-navy-chandelier',
    'wd-purple-temple-ganesh',
    'wd-scene-crimson-mandap',
    'wd-scene-emerald-mandap',
    'wd-peshwai-wada-royal',
    'wd-palkhi-baraat-sunset',
  ];
  for (const id of removedIds) {
    assert.equal(ids.has(id), false, `Removed template ${id} must not be present`);
  }

  const weddingStyle = BIODATA_TEMPLATES.filter((t) => Boolean(t.isWeddingStyle));
  const classic = BIODATA_TEMPLATES.filter((t) => !t.isWeddingStyle);
  assert.equal(weddingStyle.length, 8);
  assert.equal(classic.length, 16);
});

test('all wedding-style templates define artworkKey, non-classic layoutMode, and bounded safeInsets', () => {
  for (const tpl of BIODATA_TEMPLATES) {
    assert.ok(isValidColor(tpl.paperBg), `${tpl.id} invalid paperBg`);
    assert.ok(isValidColor(tpl.primary), `${tpl.id} invalid primary`);
    assert.ok(isValidColor(tpl.accent), `${tpl.id} invalid accent`);
    assert.ok(isValidColor(tpl.sectionBg), `${tpl.id} invalid sectionBg`);
    assert.ok(isValidColor(tpl.textColor), `${tpl.id} invalid textColor`);
    assert.ok(isValidColor(tpl.labelColor), `${tpl.id} invalid labelColor`);
    assert.ok(isValidColor(tpl.panelBg), `${tpl.id} invalid panelBg`);
    assert.ok(isValidColor(tpl.panelBorder), `${tpl.id} invalid panelBorder`);

    if (tpl.isWeddingStyle) {
      assert.ok(tpl.artworkKey && tpl.artworkKey.length > 0, `${tpl.id} missing artworkKey`);
      assert.notEqual(
        getBiodataLayoutMode(tpl),
        'classic-frame',
        `${tpl.id} must use an illustrated layout mode`
      );
      assert.equal(isIllustratedTemplate(tpl), true, `${tpl.id} should be illustrated`);
      assert.ok(tpl.safeInsets, `${tpl.id} missing safeInsets`);
      const { top, right, bottom, left } = tpl.safeInsets;
      assert.ok(top >= 0 && right >= 0 && bottom >= 0 && left >= 0, `${tpl.id} negative safeInsets`);
      assert.ok(left + right < 85, `${tpl.id} horizontal safeInsets too tight`);
      assert.ok(top + bottom < 85, `${tpl.id} vertical safeInsets too tight`);
    } else {
      assert.equal(getBiodataLayoutMode(tpl), 'classic-frame');
      assert.equal(isIllustratedTemplate(tpl), false);
    }
  }
});

test('filterBiodataTemplates handles every category tab accurately', () => {
  for (const cat of BIODATA_TEMPLATE_CATEGORIES) {
    const filtered = filterBiodataTemplates(BIODATA_TEMPLATES, cat.id);
    if (cat.id === 'all') {
      assert.equal(filtered.length, 24);
    } else if (cat.id === 'wedding-style') {
      assert.equal(filtered.length, 8);
      assert.ok(filtered.every((t) => t.isWeddingStyle));
    } else {
      assert.ok(filtered.length > 0, `Category ${cat.id} should have templates`);
      assert.ok(filtered.every((t) => t.category === cat.id));
    }
  }
});

test('font helpers resolve all 6 Marathi calligraphy fonts and fall back safely', () => {
  assert.equal(BIODATA_FONTS.length, 6);
  for (const f of BIODATA_FONTS) {
    assert.equal(getBiodataFontOption(f.id).id, f.id);
    assert.ok(getBiodataHeadingFamily(f.id).length > 0);
  }
  assert.equal(getBiodataFontOption(undefined).id, BIODATA_FONTS[0].id);
});

test('calculateBiodataCompleteness scores sample higher than blank', () => {
  const sample = calculateBiodataCompleteness(createSampleMarathiBiodata('groom'));
  const blank = calculateBiodataCompleteness(createBlankMarathiBiodata());
  assert.ok(sample.percent > 80);
  assert.equal(blank.percent, 0);
});
