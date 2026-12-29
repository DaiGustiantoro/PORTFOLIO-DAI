export const ROLE_WORDS = [
  'Videografer',
  'Colorist',
  '3D Animator',
  'UI/UX Designer',
  'Web Creator',
  'Content Lead',
];

export interface GradingPreset {
  id: string;
  label: string;
  color: string;
  badge: string;
  beforeBadge?: string;
  beforeImage?: string | null;
  afterImage?: string | null;
  enabled?: boolean;
  showScope?: boolean;
  scopeColor?: string;
  title: string;
  desc: string;
  tool: string;
  filter: string;
  metrics: { k: string; v: string }[];
  scope: number[];
}

export const GRADING_PRESETS: GradingPreset[] = [
  {
    id: 'warm',
    label: 'Warm Craft',
    color: '#ff6a00',
    badge: 'GRADED · WARM CRAFT',
    title: 'Warm Craft — RAWALO ANYAMI',
    desc: 'Menghangatkan midtone kayu dan bahan alami sambil menjaga kontras lembut agar tekstur kerajinan menonjol tajam di layar ponsel.',
    tool: 'Workflow: Adobe Premiere Pro · Lumetri & Curves',
    filter: 'contrast(1.16) saturate(1.24) sepia(0.18) brightness(1.03)',
    metrics: [
      { k: 'Temperature', v: '+18 Warm' },
      { k: 'Contrast', v: '+24 Soft' },
      { k: 'Saturation', v: '118%' },
      { k: 'Shadows', v: 'Amber Deep' },
    ],
    scope: [28, 44, 62, 78, 66, 84, 92, 74, 56, 68, 82, 90, 64, 48, 38, 52, 70, 58, 42, 30],
  },
  {
    id: 'fresh',
    label: 'Fresh Outdoor',
    color: '#0fbf5f',
    badge: 'GRADED · FRESH OUTDOOR',
    title: 'Fresh Outdoor — MENGGALA RANCH',
    desc: 'Mengangkat saturasi hijau alam secara natural dan menjaga highlight langit tetap bersih agar suasana peternakan terasa segar serta hidup.',
    tool: 'Workflow: Adobe Premiere Pro · HSL Secondary',
    filter: 'contrast(1.12) saturate(1.32) hue-rotate(-6deg) brightness(1.05)',
    metrics: [
      { k: 'Temperature', v: '+4 Balanced' },
      { k: 'Contrast', v: '+16 Crisp' },
      { k: 'Saturation', v: '126%' },
      { k: 'Highlights', v: 'Soft Roll-Off' },
    ],
    scope: [22, 36, 48, 72, 88, 94, 80, 68, 86, 92, 74, 60, 46, 64, 78, 66, 52, 38, 28, 22],
  },
  {
    id: 'cinema',
    label: 'Cinematic Event',
    color: '#0061ff',
    badge: 'GRADED · CINEMATIC',
    title: 'Cinematic Event — After Movie',
    desc: 'Kontras lebih tegas dengan bayangan sejuk dan sorotan hangat untuk menciptakan rasa dramatis pada after movie dan video teaser acara.',
    tool: 'Workflow: Adobe Premiere Pro · Color Wheels',
    filter: 'contrast(1.26) saturate(1.14) hue-rotate(8deg) brightness(0.98)',
    metrics: [
      { k: 'Temperature', v: '-6 Cool Base' },
      { k: 'Contrast', v: '+32 Punchy' },
      { k: 'Saturation', v: '114%' },
      { k: 'Shadows', v: 'Deep Teal' },
    ],
    scope: [62, 78, 86, 74, 54, 42, 36, 48, 66, 84, 90, 72, 50, 38, 56, 74, 88, 68, 46, 32],
  },
];

export interface TimelineClip {
  id: string;
  start: number;
  width: number;
  label: string;
  bg: string;
  tool: string;
  dur: string;
  desc: string;
}

export interface TimelineTrack {
  track: string;
  clips: TimelineClip[];
}

export const TIMELINE_TRACKS: TimelineTrack[] = [
  {
    track: 'V3 · Title',
    clips: [
      {
        id: 't-hook',
        start: 6,
        width: 22,
        label: 'Hook Title Intro',
        bg: 'linear-gradient(135deg,#ff6a00,#d94e00)',
        tool: 'Adobe Illustrator + Premiere Pro',
        dur: '00:00:36',
        desc: 'Teks pembuka tegas dengan animasi skala pegas agar penonton langsung tertarik dalam 3 detik pertama.',
      },
      {
        id: 't-cta',
        start: 68,
        width: 24,
        label: 'Lower Third & CTA',
        bg: 'linear-gradient(135deg,#ff852e,#cc4d00)',
        tool: 'Figma UI/UX + Premiere Pro',
        dur: '00:00:44',
        desc: 'Penutup informasi acara dan ajakan bertindak dengan tipografi bersih serta konsisten identitas visual.',
      },
    ],
  },
  {
    track: 'V2 · B-Roll / 3D',
    clips: [
      {
        id: 't-3d',
        start: 22,
        width: 32,
        label: 'Aset 3D Blender Shot',
        bg: 'linear-gradient(135deg,#6c5cff,#4534d6)',
        tool: 'Blender 3D',
        dur: '00:01:12',
        desc: 'Sisipan pemodelan arsitektur atau objek 3D low-poly untuk memperjelas visual cerita yang sulit diambil di lapangan.',
      },
      {
        id: 't-ovl',
        start: 60,
        width: 20,
        label: 'Overlay Detail',
        bg: 'linear-gradient(135deg,#8b7bff,#5341f0)',
        tool: 'Adobe Photoshop',
        dur: '00:00:38',
        desc: 'Komposisi elemen grafis tambahan dan framing detail untuk menjaga variasi visual.',
      },
    ],
  },
  {
    track: 'V1 · Main Edit',
    clips: [
      {
        id: 't-cut',
        start: 0,
        width: 46,
        label: 'Main Footage + Cut',
        bg: 'linear-gradient(135deg,#0061ff,#0042b5)',
        tool: 'Adobe Premiere Pro',
        dur: '00:02:18',
        desc: 'Pemilihan best-take dan pemotongan mengikuti tempo cerita agar tidak ada momen kosong yang membosankan.',
      },
      {
        id: 't-grade',
        start: 48,
        width: 48,
        label: 'Color Grading Final',
        bg: 'linear-gradient(135deg,#2b7dff,#0052d6)',
        tool: 'Adobe Premiere Pro (Lumetri)',
        dur: '00:02:24',
        desc: 'Penyelarasan eksposur, warna kulit, dan pembentukan mood visual akhir agar konsisten dari awal hingga akhir.',
      },
    ],
  },
  {
    track: 'A1 · VO & SFX',
    clips: [
      {
        id: 't-vo',
        start: 8,
        width: 36,
        label: 'Voice Over Narasi',
        bg: 'linear-gradient(135deg,#0bb5a0,#067a6b)',
        tool: 'Adobe Premiere Pro',
        dur: '00:01:48',
        desc: 'Pembersihan noise ringan dan penyesuaian level suara agar narasi tetap jelas terdengar di speaker ponsel.',
      },
      {
        id: 't-sfx',
        start: 49,
        width: 28,
        label: 'Whoosh & Riser SFX',
        bg: 'linear-gradient(135deg,#1fd1ba,#0a8f7e)',
        tool: 'CapCut / Premiere Pro',
        dur: '00:01:02',
        desc: 'Efek transisi halus untuk mempertegas perpindahan adegan dan menaikkan energi visual.',
      },
    ],
  },
  {
    track: 'A2 · Musik',
    clips: [
      {
        id: 't-bgm',
        start: 0,
        width: 96,
        label: 'Background Track · Beat-Synced Cut',
        bg: 'linear-gradient(135deg,#0fbf5f,#078541)',
        tool: 'Adobe Premiere Pro + CapCut',
        dur: '00:04:48',
        desc: 'Pemotongan gambar disinkronkan pada ketukan musik dengan transisi fade dinamis saat narasi masuk.',
      },
    ],
  },
];

export const WORKFLOW_STEPS = [
  {
    num: 'STEP 01',
    color: '#0061ff',
    title: 'Riset & Brief',
    desc: 'Memahami tujuan pesan, audiens, referensi visual, serta batasan waktu agar konsep tidak meleset sejak awal.',
    output: 'Angle & Moodboard',
  },
  {
    num: 'STEP 02',
    color: '#6c5cff',
    title: 'Konsep & Sketsa',
    desc: 'Menyusun storyboard, shot list, wireframe Figma, atau struktur layout sebelum masuk ke tahap produksi penuh.',
    output: 'Storyboard / Wireframe',
  },
  {
    num: 'STEP 03',
    color: '#ff6a00',
    title: 'Produksi & Eksekusi',
    desc: 'Eksekusi pengambilan gambar, pemodelan Blender, desain aset, atau coding dengan koordinasi tim yang ringkas.',
    output: 'Draf Karya & Review',
  },
  {
    num: 'STEP 04',
    color: '#0fbf5f',
    title: 'Finishing & Tayang',
    desc: 'Color grading, poles animasi, pengecekan kualitas multi-layar, caption copywriting, dan publikasi tepat deadline.',
    output: 'Final Deliverable',
  },
];

export const SERVICES_LIST = [
  {
    id: 'video',
    color: '#ff6a00',
    title: 'Video Event & Aftermovie',
    desc: 'Liputan dokumentasi, editing ritmis, color grading, hingga versi pendek siap unggah ke Reels/TikTok.',
    points: ['Highlight 1–3 menit + Reels', 'Color grading konsisten', 'Audio rapi & beat-cut'],
    eta: '3–6 Hari',
    label: 'Populer',
  },
  {
    id: '3d',
    color: '#6c5cff',
    title: 'Aset & Animasi 3D Blender',
    desc: 'Pemodelan karakter/objek low-poly, arsitektur historis, hingga animasi pendek siap tayang atau cetak 3D.',
    points: ['Mesh bersih & proporsional', 'Lighting & render siap pakai', 'Berbasis sertifikasi BNSP'],
    eta: '5–10 Hari',
    label: 'BNSP',
  },
  {
    id: 'design',
    color: '#0061ff',
    title: 'Desain Feed, Poster & UI/UX',
    desc: 'Kampanye visual organisasi/UMKM, carousel Instagram, poster acara, dan prototipe antarmuka di Figma.',
    points: ['Grid konsisten & mudah dibaca', 'Copywriting caption ber-hook', 'File master rapi'],
    eta: '2–4 Hari',
    label: 'Cepat',
  },
  {
    id: 'web',
    color: '#0fbf5f',
    title: 'Web Portofolio & Interaktif',
    desc: 'Halaman landing page modern, portofolio responsif, dan eksperimen web interaktif berbasis React/HTML/CSS/JS.',
    points: ['Mobile-friendly & ringan', 'Animasi halus & interaktif', 'Struktur data mudah dirawat'],
    eta: '4–8 Hari',
    label: 'Custom',
  },
];

export const SETUP_STRIP = [
  {
    kicker: 'Fokus Akademik',
    title: 'Teknologi Informasi · TI24A',
    items: [
      'Analisis & Desain Sistem (DFD/UML)',
      'Pemrograman Web & Mobile',
      'Jaringan Komputer & Audit TI (COBIT 19)',
    ],
  },
  {
    kicker: 'Komunikasi & Kerja Tim',
    title: 'Bahasa & Kolaborasi',
    items: [
      'Bahasa Indonesia (Aktif & Copywriting)',
      'Bahasa Inggris (Teknis & Riset)',
      'Koordinasi tim kreatif, teknis & volunteer',
    ],
  },
  {
    kicker: 'Ketersediaan Proyek',
    title: 'Lokasi & Format Delivery',
    items: [
      'On-site Purwokerto & Remote Indonesia',
      'Struktur file rapi (master & siap tayang)',
      'Fleksibel untuk organisasi, UMKM & magang',
    ],
  },
];

export const PRINCIPLES_LIST = [
  {
    color: '#0061ff',
    quote:
      '“Konten yang kuat selalu lahir dari konsep dan riset yang jelas, bukan dari kebetulan saat kamera mulai merekam.”',
    title: 'Prinsip 01',
    sub: 'Konsep dulu, baru produksi',
  },
  {
    color: '#6c5cff',
    quote:
      '“Warna, tipografi, dan ritme gerak menentukan rasa. Detail kecil itulah yang membedakan karya biasa dengan yang diingat.”',
    title: 'Prinsip 02',
    sub: 'Detail visual itu krusial',
  },
  {
    color: '#0fbf5f',
    quote:
      '“Deadline publikasi tidak bisa ditawar. Alur kerja yang rapi dan tepat waktu adalah bagian dari kualitas karya.”',
    title: 'Prinsip 03',
    sub: 'Disiplin sampai tayang',
  },
];

export const FAQ_ITEMS = [
  {
    q: "Siapa Da'i Gustiantoro?",
    a: 'Mahasiswa Teknologi Informasi (S1) semester 5 kelas TI24A di Universitas Amikom Purwokerto (NIM 24SA31A005) yang memiliki sertifikasi kompetensi BNSP 3D Animation. Di organisasi, saya menjabat Koordinator Content Creator UKM INTERMEDIA periode 2025/2026 dan Koordinator Volunteer Pentas Banjoemas.',
  },
  {
    q: 'Keahlian utamanya apa saja?',
    a: 'Content creation, videografi, video editing (Adobe Premiere Pro & CapCut), color grading, pemodelan & animasi 3D (Blender), desain grafis & UI/UX (Figma UI/UX, Adobe Illustrator, Adobe Photoshop), caption copywriting, serta pembuatan website dan game HTML interaktif.',
  },
  {
    q: 'Bagaimana cara kerja CV Formal otomatis di web ini?',
    a: 'CV Formal dibangun otomatis langsung dari data yang sama dengan halaman web dan tersinkronkan ke Supabase. Tampilannya resmi rata kiri, hitam-putih A4 ATS-friendly (Times New Roman / Sans Formal) dan seluruh isi maupun bagian yang tampil dapat diatur langsung dari tab CV Formal di halaman /admin.',
  },
  {
    q: 'Proyek apa yang paling berkesan sejauh ini?',
    a: 'Memimpin produksi konten UKM INTERMEDIA satu periode penuh, memproduksi dokumenter animasi 3D Sukarjo Wiryopranoto & Benteng Pendem Cilacap, merancang pion 3D boardgame budaya Banyumas, serta color grading footage lapangan RAWALO ANYAMI dan MENGGALA RANCH.',
  },
  {
    q: 'Bisa kolaborasi untuk proyek apa saja?',
    a: 'Dokumentasi dan after movie acara, manajemen feed Instagram & poster publikasi, aset atau animasi 3D low-poly, color grading video UMKM/brand, desain UI/UX di Figma, hingga pembuatan landing page atau web portofolio interaktif. Kamu bisa langsung menyusun brief lewat Pembuat Brief Proyek di bagian Kontak.',
  },
  {
    q: 'Apakah data portofolio ini bisa diperbarui lewat dashboard admin?',
    a: 'Ya. Seluruh data profil, nomor WhatsApp, pengaturan CV Formal, karya, pengalaman, pendidikan, keahlian, dan pencapaian sudah terhubung ke Supabase serta dapat dikelola langsung melalui halaman /admin dengan login aman.',
  },
];

export const TOOL_MARQUEE_ITEMS = [
  { name: 'Blender', color: '#ff6a00' },
  { name: 'Adobe Premiere Pro', color: '#6c5cff' },
  { name: 'CapCut', color: '#15161a' },
  { name: 'Figma UI/UX', color: '#0061ff' },
  { name: 'Adobe Illustrator', color: '#f59e0b' },
  { name: 'Adobe Photoshop', color: '#0284c7' },
  { name: 'HTML/CSS/JS', color: '#0fbf5f' },
  { name: 'GitHub & Docker', color: '#0bb5a0' },
  { name: 'Fotografi & Videografi', color: '#ef4444' },
  { name: 'Koordinasi Tim Kreatif', color: '#c6f135', darkText: true },
];
