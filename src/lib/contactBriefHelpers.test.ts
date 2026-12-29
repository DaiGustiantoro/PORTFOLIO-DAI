import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCleanWhatsappHref,
  DEFAULT_WA_BODY_TEMPLATE,
  DEFAULT_WA_CLOSING,
  DEFAULT_WA_OPENING,
  formatFooterCopyright,
  getActiveBriefOptions,
  normalizeWaDigits,
  renderWhatsappBriefMessage,
  sanitizeNavOrAnchorHref,
  sanitizeSocialHref,
} from './contactBriefHelpers';

test('normalizeWaDigits converts Indonesian formats to digits-only 62...', () => {
  assert.equal(normalizeWaDigits('0857-2603-8795'), '6285726038795');
  assert.equal(normalizeWaDigits('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizeWaDigits('81234567890'), '6281234567890');
  assert.equal(buildCleanWhatsappHref('0857-2603-8795', 'Halo'), 'https://wa.me/6285726038795?text=Halo');
});

test('sanitizeSocialHref and sanitizeNavOrAnchorHref allow safe protocols and block javascript:', () => {
  assert.equal(sanitizeSocialHref('https://instagram.com/user'), 'https://instagram.com/user');
  assert.equal(sanitizeSocialHref('mailto:test@example.com'), 'mailto:test@example.com');
  assert.equal(sanitizeSocialHref('test@example.com'), 'mailto:test@example.com');
  assert.equal(sanitizeSocialHref('javascript:alert(1)'), '');
  assert.equal(sanitizeSocialHref('data:text/html,hi'), '');
  assert.equal(sanitizeNavOrAnchorHref('#kontak'), '#kontak');
  assert.equal(sanitizeNavOrAnchorHref('javascript:void(0)'), '');
});

test('getActiveBriefOptions filters disabled structured items and falls back to legacy string[]', () => {
  const structured = [
    { id: '1', label: 'Desain', enabled: true },
    { id: '2', label: 'Hidden', enabled: false },
    { id: '3', label: '   ', enabled: true },
  ];
  assert.deepEqual(
    getActiveBriefOptions(structured, ['Legacy']).map((x) => x.label),
    ['Desain']
  );
  assert.deepEqual(
    getActiveBriefOptions([], ['A', 'B']).map((x) => x.label),
    ['A', 'B']
  );
  assert.deepEqual(getActiveBriefOptions([], undefined), []);
});

test('renderWhatsappBriefMessage substitutes placeholders, omits empty optionals, and respects includeBudget', () => {
  const fullMsg = renderWhatsappBriefMessage({
    opening: DEFAULT_WA_OPENING,
    bodyTemplate: DEFAULT_WA_BODY_TEMPLATE,
    closing: DEFAULT_WA_CLOSING,
    includeBudget: true,
    values: {
      judul_proyek: 'Video Teaser',
      nama: 'Budi',
      layanan: 'Video Editing',
      budget: 'Rp 500.000',
      timeline: '1 minggu',
      brand: '',
      volume: '',
      detail: 'Cepat dan rapi',
      nama_pemilik: "Da'i",
    },
  });
  assert.ok(fullMsg.includes('*BRIEF PROYEK BARU — Video Teaser*'));
  assert.ok(fullMsg.includes('• Nama: Budi'));
  assert.ok(fullMsg.includes('• Range Budget: Rp 500.000'));
  assert.ok(fullMsg.includes('• Deskripsi Konsep:\nCepat dan rapi'));
  assert.ok(!fullMsg.includes('Brand / Instansi'));
  assert.ok(!fullMsg.includes('Perkiraan Jumlah/Durasi'));
  assert.ok(fullMsg.includes("Dikirim melalui Portofolio Da'i"));

  const noBudgetMsg = renderWhatsappBriefMessage({
    opening: 'Halo {{nama_pemilik}}',
    bodyTemplate: '• Budget: {{budget}}\n• Layanan: {{layanan}}',
    closing: 'Terima kasih',
    includeBudget: false,
    values: { nama_pemilik: 'Dai', layanan: '3D', budget: 'Rp 1jt' },
  });
  assert.ok(!noBudgetMsg.includes('Budget'));
  assert.ok(noBudgetMsg.includes('• Layanan: 3D'));
});

test('formatFooterCopyright replaces single and double brace tokens', () => {
  const out = formatFooterCopyright(
    '© {year} {full_name} — {major} · {{university}}.',
    { full_name: "Da'i Gustiantoro", major: 'TI', university: 'Amikom' },
    2026
  );
  assert.equal(out, "© 2026 Da'i Gustiantoro — TI · Amikom.");
});
