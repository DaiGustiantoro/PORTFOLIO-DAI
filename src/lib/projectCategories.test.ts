import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectProjectCategories,
  DEFAULT_PROJECT_CATEGORIES,
  getProjectCategoryStyle,
  isSameCategory,
  normalizeCategoryName,
} from './projectCategories';

test('normalizeCategoryName trims edges and collapses internal whitespace', () => {
  assert.equal(normalizeCategoryName('  IoT   &  Hardware  '), 'IoT & Hardware');
  assert.equal(normalizeCategoryName('   '), '');
  assert.equal(normalizeCategoryName(null), '');
});

test('collectProjectCategories merges defaults and custom Supabase categories without case duplicates', () => {
  const merged = collectProjectCategories(
    [
      { category: 'Video & Color Grading' },
      { category: 'iot & hardware' },
      { category: '  Fotografi Produk  ' },
      { category: 'fotografi produk' },
      { category: '   ' },
    ],
    { includeDefaults: true }
  );

  assert.equal(merged.length, DEFAULT_PROJECT_CATEGORIES.length + 1);
  assert.ok(merged.includes('IoT & Hardware'));
  assert.ok(merged.includes('Fotografi Produk'));
  assert.equal(merged.filter((c) => c.toLowerCase() === 'iot & hardware').length, 1);
});

test('collectProjectCategories without defaults only returns categories present in project data', () => {
  const dynamic = collectProjectCategories([
    { category: 'IoT & Hardware' },
    { category: '  IoT   & Hardware ' },
    { category: 'AI & Riset' },
    { category: '' },
  ]);

  assert.deepEqual(dynamic, ['IoT & Hardware', 'AI & Riset']);
  assert.ok(isSameCategory('  IoT & Hardware ', 'iot   & hardware'));
  assert.ok(!isSameCategory('IoT & Hardware', 'AI & Riset'));
});

test('getProjectCategoryStyle returns themed icons and safe fallback for unknown categories', () => {
  assert.equal(getProjectCategoryStyle('IoT & Hardware').iconKey, 'cpu');
  assert.equal(getProjectCategoryStyle('Sistem ESP32 Kampus').iconKey, 'cpu');
  assert.equal(getProjectCategoryStyle('3D & Animasi').iconKey, 'box');
  assert.equal(getProjectCategoryStyle('Video & Color Grading').iconKey, 'film');
  assert.equal(getProjectCategoryStyle('Desain & Branding').iconKey, 'palette');
  assert.equal(getProjectCategoryStyle('Web & Konten').iconKey, 'globe');

  const customStyle = getProjectCategoryStyle('Fotografi & Dokumenter');
  assert.ok(customStyle.badgeClass.length > 0);
  assert.ok(customStyle.artworkGradient.length > 0);
  assert.ok(getProjectCategoryStyle('').badgeClass.length > 0);
});
