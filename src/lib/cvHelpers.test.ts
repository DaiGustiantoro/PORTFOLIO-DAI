import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCvPrintFitScale,
  extractOrganizationsForCv,
  normalizeCvSettings,
  resolveCvTextSizePreset,
  sanitizePublicCvLabel,
  splitAchievementsForCv,
  truncateClean,
} from './cvSettings';
import {
  computeFitDimensions,
  formatFileSizeId,
  isHeicImageFile,
  replaceFileExtension,
  shouldCompressCvImage,
} from './imageCompression';

test('sanitizePublicCvLabel cleans Formal and A4 labels into concise CV text', () => {
  assert.equal(sanitizePublicCvLabel('CV Formal'), 'CV');
  assert.equal(sanitizePublicCvLabel('CV Formal (A4)'), 'CV');
  assert.equal(sanitizePublicCvLabel('CV Formal Otomatis (A4 Hitam-Putih ATS)'), 'CV');
  assert.equal(sanitizePublicCvLabel('Preview & Unduh CV Formal'), 'Preview & Unduh CV');
  assert.equal(sanitizePublicCvLabel('Simpan PDF / Cetak A4'), 'Unduh / Cetak PDF');
  assert.equal(
    sanitizePublicCvLabel('Header rata kiri · Sinkron langsung dengan data Supabase & tab CV Formal /admin'),
    '1 halaman ringkas · Sinkron langsung dengan data Supabase & tab CV /admin'
  );
  assert.equal(sanitizePublicCvLabel('', 'CV'), 'CV');
});

test('normalizeCvSettings fills defaults safely for legacy JSONB records', () => {
  const s = normalizeCvSettings({
    full_name: "Da'i",
    show_photo: true,
    sections: { summary: false },
  });
  assert.equal(s.full_name, "Da'i");
  assert.equal(s.show_photo, true);
  assert.equal(s.photo_url, null);
  assert.equal(s.font_family, 'sans');
  assert.equal(s.max_experiences, 4);
  assert.equal(s.max_projects, 4);
  assert.equal(s.max_certifications, 3);
  assert.equal(s.max_awards, 4);
  assert.equal(s.max_organizations, 3);
  assert.equal(s.sections.summary, false);
  assert.equal(s.sections.certifications, true);
  assert.equal(s.sections.organizations, true);
  assert.equal(s.sections.activities, true);
  assert.equal(s.sections.social_links, true);
});

test('splitAchievementsForCv separates certifications and awards cleanly', () => {
  const { certifications, awards } = splitAchievementsForCv([
    {
      id: '1',
      title: 'Sertifikasi Kompetensi 3D Animation',
      issuer: 'BNSP',
      year: '2025',
      description: '',
      source_url: null,
      status: 'published',
    },
    {
      id: '2',
      title: 'Juara 1 Lomba Video Kreatif',
      issuer: 'Festival Kampus',
      year: '2026',
      description: '',
      source_url: null,
      status: 'published',
    },
  ]);
  assert.equal(certifications.length, 1);
  assert.equal(certifications[0].id, '1');
  assert.equal(awards.length, 1);
  assert.equal(awards[0].id, '2');
});

test('extractOrganizationsForCv filters org/volunteer roles and honors limit', () => {
  const orgs = extractOrganizationsForCv(
    [
      {
        id: 'e1',
        role: 'Koordinator Content Creator',
        organization: 'UKM INTERMEDIA',
        period: '2025–2026',
        location: '',
        bullets: [],
        sort_order: 1,
      },
      {
        id: 'e2',
        role: 'Freelance Video Editor',
        organization: 'RAWALO ANYAMI',
        period: '2025',
        location: '',
        bullets: [],
        sort_order: 2,
      },
      {
        id: 'e3',
        role: 'Koordinator Volunteer',
        organization: 'Pentas Banjoemas',
        period: '2026',
        location: '',
        bullets: [],
        sort_order: 3,
      },
    ],
    1
  );
  assert.equal(orgs.length, 1);
  assert.equal(orgs[0].organization, 'UKM INTERMEDIA');
});

test('truncateClean avoids cutting words in half', () => {
  assert.equal(truncateClean('Halo ini kalimat yang sangat panjang sekali', 20), 'Halo ini kalimat…');
  assert.equal(truncateClean('Pendek', 20), 'Pendek');
});

test('computeFitDimensions preserves aspect ratio and never upscales', () => {
  assert.deepEqual(computeFitDimensions(4000, 3000, 1200), { width: 1200, height: 900 });
  assert.deepEqual(computeFitDimensions(2000, 4000, 1200), { width: 600, height: 1200 });
  assert.deepEqual(computeFitDimensions(800, 600, 1200), { width: 800, height: 600 });
});

test('formatFileSizeId formats bytes, KB, and MB with Indonesian comma', () => {
  assert.equal(formatFileSizeId(512), '512 B');
  assert.equal(formatFileSizeId(420 * 1024), '420 KB');
  assert.equal(formatFileSizeId(7.4 * 1024 * 1024), '7,4 MB');
});

test('isHeicImageFile detects HEIC/HEIF by mime or extension', () => {
  assert.equal(isHeicImageFile({ type: 'image/heic', name: 'photo.jpg' }), true);
  assert.equal(isHeicImageFile({ type: '', name: 'IMG_1234.HEIC' }), true);
  assert.equal(isHeicImageFile({ type: 'image/jpeg', name: 'portrait.jpg' }), false);
});

test('shouldCompressCvImage triggers over 5 MB or large dimension > 1 MB', () => {
  assert.equal(shouldCompressCvImage(6 * 1024 * 1024, 1000, 1000), true);
  assert.equal(shouldCompressCvImage(1.5 * 1024 * 1024, 2400, 1800), true);
  assert.equal(shouldCompressCvImage(800 * 1024, 2400, 1800), false);
  assert.equal(shouldCompressCvImage(2 * 1024 * 1024, 1000, 800), false);
});

test('replaceFileExtension aligns extension with compressed output mime type', () => {
  assert.equal(replaceFileExtension('foto profil.PNG', 'image/webp'), 'foto profil.webp');
  assert.equal(replaceFileExtension('portrait.heic', 'image/jpeg'), 'portrait.jpg');
});

test('resolveCvTextSizePreset scales font, spacing, line-height, and padding monotonically', () => {
  const kompak = resolveCvTextSizePreset('10pt');
  const sedang = resolveCvTextSizePreset('10.5pt');
  const lega = resolveCvTextSizePreset('11pt');
  const fallback = resolveCvTextSizePreset('invalid');

  assert.equal(kompak.fontScale < sedang.fontScale && sedang.fontScale < lega.fontScale, true);
  assert.equal(kompak.spaceScale < sedang.spaceScale && sedang.spaceScale < lega.spaceScale, true);
  assert.equal(kompak.lineHeight < sedang.lineHeight && sedang.lineHeight < lega.lineHeight, true);
  assert.equal(kompak.paddingMm.y < sedang.paddingMm.y && sedang.paddingMm.y < lega.paddingMm.y, true);
  assert.equal(fallback.key, '10.5pt');
});

test('computeCvPrintFitScale leaves fitting content at 1 and shrinks slight overflow safely', () => {
  assert.equal(computeCvPrintFitScale(950, 1030), 1);
  assert.equal(computeCvPrintFitScale(1030, 1030), 1);
  const slight = computeCvPrintFitScale(1090, 1030);
  assert.equal(slight < 1 && slight > 0.9, true);
  assert.equal(computeCvPrintFitScale(2000, 1030, 0.82), 0.82);
  assert.equal(computeCvPrintFitScale(0, 1030), 1);
});



