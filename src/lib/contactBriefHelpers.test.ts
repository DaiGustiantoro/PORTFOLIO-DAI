import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCasualWhatsappMessage,
  buildCleanWhatsappHref,
  buildFullContactWhatsappMessage,
  buildGmailComposeHref,
  buildMailtoHref,
  DEFAULT_WA_BODY_TEMPLATE,
  DEFAULT_WA_CLOSING,
  DEFAULT_WA_OPENING,
  formatFooterCopyright,
  getActiveBriefOptions,
  KEPERLUAN_OPTIONS,
  normalizeWaDigits,
  renderWhatsappBriefMessage,
  sanitizeNavOrAnchorHref,
  sanitizePublicContactCopy,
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

test('sanitizePublicContactCopy removes Brief Proyek phrasing and normalizes pronouns', () => {
  assert.equal(sanitizePublicContactCopy('Buat Brief Proyek'), 'Hubungi Aku');
  assert.equal(sanitizePublicContactCopy('Isi Brief Proyek'), 'Hubungi Aku');
  assert.equal(sanitizePublicContactCopy('Salin Brief'), 'Salin Pesan');
  assert.equal(
    sanitizePublicContactCopy('*BRIEF PROYEK BARU — {{judul_proyek}}*'),
    '*HUBUNGI AKU — {{judul_proyek}}*'
  );
  assert.equal(
    sanitizePublicContactCopy('Brief siap, langsung eksekusi'),
    'Konsep siap, langsung eksekusi'
  );
  assert.equal(
    sanitizePublicContactCopy('Ceritakan kebutuhan Anda kepada saya.'),
    'Ceritakan kebutuhan kamu kepada aku.'
  );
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

test('renderWhatsappBriefMessage substitutes all placeholders, omits empty optionals, and injects Keperluan', () => {
  const fullMsg = renderWhatsappBriefMessage({
    opening: DEFAULT_WA_OPENING,
    bodyTemplate: DEFAULT_WA_BODY_TEMPLATE,
    closing: DEFAULT_WA_CLOSING,
    includeBudget: true,
    values: {
      keperluan: 'Proyek Freelance',
      judul_proyek: 'Video Teaser',
      nama: 'Budi',
      layanan: 'Video Editing',
      tujuan: 'Event / Organisasi',
      deliverable: 'Video 9:16 (Reels/TikTok/Shorts)',
      budget: 'Rp 500.000',
      timeline: '1 minggu',
      koordinasi: 'Chat WA saja',
      brand: '',
      volume: '',
      detail: 'Cepat dan rapi',
      referensi: 'https://instagram.com/contoh',
      nama_pemilik: "Da'i",
    },
  });
  assert.ok(fullMsg.includes('*HUBUNGI AKU — Video Teaser*'));
  assert.ok(!fullMsg.includes('BRIEF PROYEK'));
  assert.ok(fullMsg.includes('• Keperluan: Proyek Freelance'));
  assert.ok(fullMsg.includes('• Nama: Budi'));
  assert.ok(fullMsg.includes('• Range Budget: Rp 500.000'));
  assert.ok(fullMsg.includes('• Link Referensi: https://instagram.com/contoh'));
  assert.ok(fullMsg.includes('• Cerita / Deskripsi:\nCepat dan rapi'));
  assert.ok(!fullMsg.includes('Asal Instansi / Tim'));
  assert.ok(!fullMsg.includes('Perkiraan Jumlah/Durasi'));
  assert.ok(fullMsg.includes("Dikirim lewat Portofolio Da'i"));

  // Legacy Supabase template without {{keperluan}} still receives Keperluan cleanly
  const legacyTemplateMsg = renderWhatsappBriefMessage({
    opening: '*BRIEF PROYEK BARU — {{judul_proyek}}*',
    bodyTemplate: '• Layanan: {{layanan}}\n• Budget: {{budget}}',
    closing: 'Terima kasih',
    includeBudget: false,
    values: { keperluan: 'Proyek Freelance', nama_pemilik: 'Dai', layanan: '3D', budget: 'Rp 1jt' },
  });
  assert.ok(legacyTemplateMsg.includes('*HUBUNGI AKU*'));
  assert.ok(!legacyTemplateMsg.includes('—'));
  assert.ok(legacyTemplateMsg.includes('• Keperluan: Proyek Freelance'));
  assert.ok(!legacyTemplateMsg.includes('Budget'));
  assert.ok(legacyTemplateMsg.includes('• Layanan: 3D'));
});

test('buildFullContactWhatsappMessage handles full Proyek Freelance and optional non-freelance flows', () => {
  const freelanceFull = buildFullContactWhatsappMessage({
    keperluan: 'Proyek Freelance',
    isFreelance: true,
    opening: DEFAULT_WA_OPENING,
    bodyTemplate: DEFAULT_WA_BODY_TEMPLATE,
    closing: DEFAULT_WA_CLOSING,
    includeBudget: true,
    values: {
      nama: 'Raka Pratama',
      brand: 'Tim Anyami',
      kontak_balik: '0812-3456-7890',
      judul_proyek: 'After Movie Pameran',
      layanan: 'Video Editing & Motion Graphics',
      tujuan: 'Event / Organisasi',
      deliverable: 'Video 16:9 (Landscape), Video 9:16 (Reels/TikTok/Shorts)',
      volume: '1 video 90 detik',
      budget: 'Rp 500.000 – Rp 1.500.000',
      catatan_budget: 'Bisa diskusi',
      timeline: 'Cepat (1 minggu)',
      tanggal_target: '2026-12-31',
      koordinasi: 'Chat WA saja',
      detail: 'Nuansa hangat dan sinematik',
      referensi: 'https://youtu.be/demo',
      nama_pemilik: "Da'i Gustiantoro",
    },
  });
  assert.ok(freelanceFull.includes('• Keperluan: Proyek Freelance'));
  assert.ok(freelanceFull.includes('• Layanan: Video Editing & Motion Graphics'));
  assert.ok(freelanceFull.includes('• Output / Deliverable: Video 16:9 (Landscape), Video 9:16 (Reels/TikTok/Shorts)'));
  assert.ok(freelanceFull.includes('• Perkiraan Jumlah/Durasi: 1 video 90 detik'));
  assert.ok(freelanceFull.includes('• Range Budget: Rp 500.000 – Rp 1.500.000'));
  assert.ok(freelanceFull.includes('• Target Tanggal: 2026-12-31') || freelanceFull.includes('Target Tanggal: 2026-12-31'));
  assert.ok(freelanceFull.includes('• Koordinasi: Chat WA saja'));
  assert.ok(freelanceFull.includes('• Asal Instansi / Tim: Tim Anyami'));
  assert.ok(freelanceFull.includes('• Kontak Balik: 0812-3456-7890'));
  assert.ok(freelanceFull.includes('• Link Referensi: https://youtu.be/demo'));

  // Non-freelance (Kesempatan Magang) tanpa org/budget tidak meninggalkan "dari " menggantung
  const magangMsg = buildFullContactWhatsappMessage({
    keperluan: 'Kesempatan Magang',
    isFreelance: false,
    opening: DEFAULT_WA_OPENING,
    bodyTemplate: DEFAULT_WA_BODY_TEMPLATE,
    closing: DEFAULT_WA_CLOSING,
    includeBudget: true,
    values: {
      nama: 'Nadia',
      brand: '   ',
      detail: 'Kami membuka magang UI/UX & multimedia semester depan.',
      kontak_balik: 'hr@contoh.id',
      nama_pemilik: "Da'i",
    },
  });
  assert.ok(magangMsg.includes("Halo Da'i! Aku Nadia."));
  assert.ok(!magangMsg.includes('dari '));
  assert.ok(magangMsg.includes('Mau ngobrol soal *Kesempatan Magang*.'));
  assert.ok(magangMsg.includes('Kami membuka magang UI/UX & multimedia semester depan.'));
  assert.ok(magangMsg.includes('• Kontak Balik: hr@contoh.id'));
  assert.ok(!magangMsg.includes('Budget'));

  // Kolaborasi Kreatif / Lomba dengan org & referensi opsional
  const collabMsg = buildFullContactWhatsappMessage({
    keperluan: 'Kolaborasi Kreatif / Lomba',
    isFreelance: false,
    opening: DEFAULT_WA_OPENING,
    bodyTemplate: DEFAULT_WA_BODY_TEMPLATE,
    closing: DEFAULT_WA_CLOSING,
    includeBudget: true,
    values: {
      nama: 'Dina',
      brand: 'UKM Intermedia',
      judul_proyek: 'Lomba Animasi 2027',
      layanan: '3D Modeling & Animasi',
      timeline: 'Normal (2–3 minggu)',
      referensi: 'https://instagram.com/ukm',
      nama_pemilik: "Da'i",
    },
  });
  assert.ok(collabMsg.includes("Halo Da'i! Aku Dina dari UKM Intermedia."));
  assert.ok(collabMsg.includes('• Topik: Lomba Animasi 2027'));
  assert.ok(collabMsg.includes('• Bidang / Layanan: 3D Modeling & Animasi'));
  assert.ok(collabMsg.includes('• Target Waktu: Normal (2–3 minggu)'));
  assert.ok(collabMsg.includes('• Link Referensi: https://instagram.com/ukm'));
});

test('formatFooterCopyright replaces single and double brace tokens', () => {
  const out = formatFooterCopyright(
    '© {year} {full_name} — {major} · {{university}}.',
    { full_name: "Da'i Gustiantoro", major: 'TI', university: 'Amikom' },
    2026
  );
  assert.equal(out, "© 2026 Da'i Gustiantoro — TI · Amikom.");
});

test('KEPERLUAN_OPTIONS includes the four exact friendly options', () => {
  assert.deepEqual(
    [...KEPERLUAN_OPTIONS],
    [
      'Proyek Freelance',
      'Kolaborasi Kreatif / Lomba',
      'Kesempatan Magang',
      'Diskusi Umum / Kenalan',
    ]
  );
});

test('buildCasualWhatsappMessage formats message with org and omits "dari " when org is empty', () => {
  const withOrg = buildCasualWhatsappMessage({
    name: 'Raka Pratama',
    org: 'Studio Karya',
    keperluan: 'Kesempatan Magang',
    message: 'kami lagi buka posisi magang UI/UX & multimedia buat periode semester depan',
  });
  assert.equal(
    withOrg,
    "Halo Da'i! Aku Raka Pratama dari Studio Karya. Mau ngobrol soal Kesempatan Magang: kami lagi buka posisi magang UI/UX & multimedia buat periode semester depan. Kapan nih enak buat diskusi?"
  );

  const withoutOrg = buildCasualWhatsappMessage({
    name: 'Raka Pratama',
    org: '   ',
    keperluan: 'Proyek Freelance',
    message: 'butuh desain poster buat event kampus minggu depan.',
  });
  assert.equal(
    withoutOrg,
    "Halo Da'i! Aku Raka Pratama. Mau ngobrol soal Proyek Freelance: butuh desain poster buat event kampus minggu depan. Kapan nih enak buat diskusi?"
  );
  assert.ok(!withoutOrg.includes('dari '));
});

test('buildGmailComposeHref builds encoded Gmail Web Compose URL and guards invalid emails', () => {
  const url = buildGmailComposeHref(
    'daigustiantoro9@gmail.com',
    'Proyek Freelance — Video Kampus',
    "Halo Da'i!\n• Keperluan: Proyek Freelance"
  );
  assert.ok(url.startsWith('https://mail.google.com/mail/?view=cm&fs=1&to=daigustiantoro9%40gmail.com'));
  assert.ok(url.includes('&su=Proyek%20Freelance%20%E2%80%94%20Video%20Kampus'));
  assert.ok(url.includes("&body=Halo%20Da'i!%0A%E2%80%A2%20Keperluan%3A%20Proyek%20Freelance"));

  // Tolak alamat email tidak valid / berbahaya
  assert.equal(buildGmailComposeHref('javascript:alert(1)', 'Subjek', 'Isi'), '');
  assert.equal(buildGmailComposeHref('   ', 'Subjek', 'Isi'), '');
});

test('buildGmailComposeHref and buildMailtoHref cap long URLs safely without breaking encoding', () => {
  const longBody = 'Halo 🚀 detail panjang '.repeat(200);
  const gmailUrl = buildGmailComposeHref('daigustiantoro9@gmail.com', 'Judul Panjang', longBody, 600);
  assert.ok(gmailUrl.length <= 600);
  const gmailBody = new URL(gmailUrl).searchParams.get('body') || '';
  assert.ok(gmailBody.includes('Salin Pesan'));

  const mailtoUrl = buildMailtoHref('daigustiantoro9@gmail.com', 'Judul Panjang', longBody, 600);
  assert.ok(mailtoUrl.startsWith('mailto:daigustiantoro9%40gmail.com?'));
  assert.ok(mailtoUrl.length <= 600);
  const parsedMailto = new URL(mailtoUrl);
  assert.ok((parsedMailto.searchParams.get('body') || '').includes('Salin Pesan'));
});
