import { DEFAULT_CV_SETTINGS, DEFAULT_EMAIL, DEFAULT_WHATSAPP } from './cvSettings';
import type { PortfolioBundle } from './types';

/**
 * Data bawaan (single source of truth lokal) yang digunakan sebagai:
 * 1. Fallback otomatis apabila tabel Supabase masih kosong / gagal terhubung.
 * 2. Data awal untuk tombol "Isi Data Awal ke Supabase" (seed idempoten).
 */
export const DEFAULT_PORTFOLIO: PortfolioBundle = {
  profile: {
    id: 1,
    full_name: "Da'i Gustiantoro",
    nickname: 'Dai',
    headline: 'Content Creator, 3D Animator & Mahasiswa Teknologi Informasi',
    nim: '24SA31A005',
    major: 'S1 Teknologi Informasi',
    class_semester: 'Kelas TI24A · Semester 5',
    university: 'Universitas Amikom Purwokerto',
    location: 'Purwokerto, Jawa Tengah, Indonesia',
    email: DEFAULT_EMAIL,
    whatsapp: DEFAULT_WHATSAPP,
    photo_url: null,
    summary:
      'Mahasiswa S1 Teknologi Informasi semester 5 di Universitas Amikom Purwokerto yang memadukan keahlian produksi visual kreatif dengan fondasi teknis IT. Berpengalaman memimpin tim sebagai Koordinator Content Creator UKM INTERMEDIA periode 2025/2026 dan Koordinator Volunteer Pentas Banjoemas, serta tersertifikasi nasional BNSP 3D Animation. Terbiasa mengerjakan videografi, editing & color grading, pemodelan animasi 3D Blender, desain grafis & UI/UX, hingga pengembangan web interaktif secara rapi dan tepat waktu.',
    cv_settings: {
      ...DEFAULT_CV_SETTINGS,
      sections: { ...DEFAULT_CV_SETTINGS.sections },
    },
  },
  education: [
    {
      id: '11111111-1111-4111-8111-111111111101',
      institution: 'Universitas Amikom Purwokerto',
      degree: 'S1 Teknologi Informasi (Kelas TI24A · NIM 24SA31A005)',
      period: '2024 – Sekarang (Semester 5)',
      location: 'Purwokerto, Jawa Tengah',
      details: [
        'Fokus studi meliputi Analisis & Desain Sistem Informasi (ADSI), Pemrograman Web & Mobile, Jaringan Komputer, Sistem Terdistribusi, serta Audit Sistem TI (COBIT 19).',
        'Aktif mengembangkan proyek lintas bidang yang menggabungkan rekayasa perangkat lunak dengan media kreatif dan multimedia.',
      ],
      sort_order: 1,
    },
  ],
  experiences: [
    {
      id: '22222222-2222-4222-8222-222222222201',
      role: 'Koordinator Content Creator',
      organization: 'UKM INTERMEDIA — Universitas Amikom Purwokerto',
      period: '2025 – 2026',
      location: 'Purwokerto',
      bullets: [
        'Memimpin perencanaan strategi konten, kalender publikasi, dan eksekusi produksi tim kreatif, teknis, serta editor selama satu periode kepengurusan.',
        'Menggarap kampanye visual Open Recruitment, Pemilu Pengurus 2026/2027, konsistensi grid feed Instagram, caption copywriting, dan after movie penutup periode.',
        "Terlibat dalam review desain poster, video teaser, dan identitas maskot 'Kala' untuk rangkaian acara Intermedia IT Competition (IITC) serta LDK x Makrab.",
      ],
      sort_order: 1,
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      role: 'Koordinator Volunteer — Diseminasi Boardgame',
      organization: 'Pentas Banjoemas',
      period: 'November 2026',
      location: 'Banyumas / Purwokerto',
      bullets: [
        'Mengoordinasi kebutuhan, pembagian peran, dan kesiapan operasional para volunteer selama pelaksanaan kegiatan Diseminasi Boardgame budaya lokal.',
        'Menjaga kelancaran komunikasi antar panitia dan memastikan pengalaman audiens selama acara berjalan tertib.',
      ],
      sort_order: 2,
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      role: 'Desainer Aset 3D Low-Poly (Proyek Kolaborasi Dosen)',
      organization: 'Universitas Amikom Purwokerto',
      period: 'Mei 2026',
      location: 'Purwokerto',
      bullets: [
        'Merancang model 3D bergaya low-poly siap cetak 3D print untuk pion permainan papan bertema seni budaya Banyumas (Ebeg, Lengger) serta koin historis.',
        'Menyelaraskan estetika bentuk, skala cetak, dan detail karakter agar mudah dikenali dan nyaman digunakan saat diseminasi.',
      ],
      sort_order: 3,
    },
  ],
  projects: [
    {
      id: 'rawalo-anyami',
      title: 'RAWALO ANYAMI',
      category: 'Video & Color Grading',
      year: '2026',
      role: 'Colorist & Video Editor',
      tools: 'Adobe Premiere Pro, CapCut',
      client: 'UMKM Kerajinan Lidi Kelapa Rawalo',
      summary:
        'Mengolah footage mentah kerajinan lidi kelapa Anyami menjadi tampilan sinematik hangat yang menonjolkan detail tekstur alami dan ketelatenan perajin.',
      highlights: [
        'Menyeimbangkan eksposur dan warna kulit secara natural pada rekaman lapangan dengan pencahayaan beragam.',
        'Membangun tone warna hangat (warm earthy look) agar tekstur anyaman terlihat lebih tajam dan bernilai jual tinggi.',
        'Menyiapkan hasil akhir yang siap tayang di media sosial untuk mendukung promosi UMKM lokal.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 1,
    },
    {
      id: 'menggala-ranch',
      title: 'MENGGALA RANCH',
      category: 'Video & Color Grading',
      year: '2026',
      role: 'Colorist & Editor',
      tools: 'Adobe Premiere Pro, CapCut',
      client: 'Proyek Dokumentasi Outdoor',
      summary:
        'Seri footage peternakan Menggala Ranch dengan color grading hijau segar dan kontras lembut agar atmosfer alam terbuka terasa hidup di layar.',
      highlights: [
        'Menjaga konsistensi warna antar-klip outdoor meski kondisi awan dan intensitas matahari berubah.',
        'Menerapkan kurva kontras lembut (soft highlight roll-off) agar visual nyaman ditonton tanpa terlihat berlebihan.',
        'Menyusun alur potongan gambar berirama tenang sesuai karakter lokasi.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 2,
    },
    {
      id: 'dokumenter-3d',
      title: 'Dokumenter Animasi 3D Sukarjo Wiryopranoto',
      category: '3D & Animasi',
      year: '2026',
      role: '3D Modeler & Animator',
      tools: 'Blender, Adobe Premiere Pro',
      client: 'Proyek Produksi Dokumenter Sejarah',
      summary:
        'Film dokumenter animasi 3D berdurasi 5 menit terdiri dari 48 shot mengenai tokoh sejarah Sukarjo Wiryopranoto, termasuk pemodelan 3D Benteng Pendem dan Tugu Titik 0 Cilacap.',
      highlights: [
        'Riset referensi visual arsitektur lokal untuk memodelkan Benteng Pendem Cilacap dan Tugu Titik 0 secara proporsional.',
        'Menyusun 48 shot berurutan mulai dari blocking kamera, pencahayaan, rendering, hingga penyuntingan akhir.',
        'Kolaborasi tim produksi untuk menjaga alur narasi sejarah tetap menarik dan mudah dipahami.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 3,
    },
    {
      id: 'boardgame-banyumas',
      title: 'Aset Pion 3D Boardgame Budaya Banyumas',
      category: '3D & Animasi',
      year: '2026',
      role: '3D Asset Designer',
      tools: 'Blender (Low-Poly & 3D Print Prep)',
      client: 'Kolaborasi Dosen · Diseminasi Budaya',
      summary:
        'Perancangan pion permainan papan 3D bergaya low-poly siap cetak yang mengangkat kesenian Ebeg, Lengger, dan koin historis khas Banyumas.',
      highlights: [
        'Memilih pendekatan geometri low-poly agar karakter tetap ikonik sekaligus kokoh saat dicetak 3D print.',
        'Memastikan ketebalan mesh dan proporsi alas pion stabil di atas papan permainan.',
        'Digunakan langsung dalam sesi Diseminasi Boardgame pada gelaran Pentas Banjoemas.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 4,
    },
    {
      id: 'intermedia-feed',
      title: 'Feed Instagram & After Movie UKM INTERMEDIA',
      category: 'Desain & Branding',
      year: '2025–2026',
      role: 'Koordinator Content Creator',
      tools: 'Adobe Photoshop, Adobe Illustrator, Adobe Premiere Pro, CapCut',
      client: 'UKM INTERMEDIA Amikom Purwokerto',
      summary:
        'Pengelolaan penuh konten visual organisasi selama periode 2025/2026: desain grid feed Instagram, dokumentasi kegiatan, dan after movie penutup kepengurusan.',
      highlights: [
        'Menjaga kesatuan identitas visual, palet warna, dan keterbacaan tipografi di seluruh linimasa Instagram.',
        'Mengarahkan pembagian tugas antara tim kreatif, fotografer/videografer, dan editor di setiap event.',
        'Merangkum perjalanan satu periode kepengurusan menjadi after movie yang berkesan.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 5,
    },
    {
      id: 'poster-oprec',
      title: 'Kampanye Poster Oprec & Pemilu 2026/2027',
      category: 'Desain & Branding',
      year: '2026',
      role: 'Graphic Designer & Copywriter',
      tools: 'Adobe Illustrator, Adobe Photoshop, Figma UI/UX',
      client: 'UKM INTERMEDIA',
      summary:
        'Rangkaian poster publikasi open recruitment dan pemilu pengurus lengkap dengan variasi caption copywriting ber-hook kuat di tiap unggahan.',
      highlights: [
        'Merancang hierarki tipografi tegas agar informasi tanggal, syarat, dan ajakan terbaca dalam 3 detik.',
        'Menulis caption plain text siap publikasi dengan angle berbeda di setiap fase (teaser, utama, hingga extra time).',
        'Meningkatkan kejelasan informasi pendaftaran dan partisipasi audiens kampus.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 6,
    },
    {
      id: 'iitc-branding',
      title: "Teaser, Poster & Maskot 'Kala' IITC 2025",
      category: 'Desain & Branding',
      year: '2025',
      role: 'Multimedia & Branding Crew',
      tools: 'Adobe Photoshop, Adobe Illustrator, Adobe Premiere Pro',
      client: 'Intermedia IT Competition (IITC) & LDK x Makrab',
      summary:
        "Pengembangan konsep video teaser, review materi poster promosi, serta penerapan identitas maskot 'Kala' untuk kompetisi IT tahunan.",
      highlights: [
        'Menyusun konsep alur teaser agar membangun antusiasme peserta sebelum pembukaan pendaftaran.',
        "Menyelaraskan penerapan maskot 'Kala' pada berbagai media promosi digital dan cetak.",
        'Berkoordinasi lintas panitia untuk memastikan revisi desain selesai sesuai linimasa publikasi.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 7,
    },
    {
      id: 'cyclops-endgame',
      title: 'Cyclops Endgame — Game HTML 3D',
      category: 'Web & Konten',
      year: '2026',
      role: 'Web & Interactive Developer',
      tools: 'HTML/CSS/JS, GitHub',
      client: 'Eksperimen Karya Interaktif',
      summary:
        'Game aksi 3D third-person berbasis browser dengan pilihan karakter (Cyclops, Iron Man, Thor), mekanik overload serangan, dan mode survival wave tanpa akhir.',
      highlights: [
        'Dapat dimainkan langsung di browser modern tanpa instalasi tambahan.',
        'Menggabungkan HUD interaktif, efek visual laser/energi, serta kontrol responsif.',
        'Menjadi bukti eksplorasi integrasi visual aksi dengan pemrograman web.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 8,
    },
    {
      id: 'tiki-talks',
      title: 'Materi Pundit Sepak Bola — Tiki Talks',
      category: 'Web & Konten',
      year: '2026',
      role: 'Content Researcher & Scriptwriter',
      tools: 'Riset Data Pertandingan, Script Framework',
      client: 'Segmen Pembahasan Tiki Talks',
      summary:
        'Penyusunan materi syuting pundit sepak bola Eropa meliputi rekap laga, susunan pemain, fun fact statistik, dan poin debat siap bawakan di depan kamera.',
      highlights: [
        'Mengolah data pertandingan liga top Eropa menjadi poin pembicaraan yang ringkas dan tajam.',
        'Menyusun struktur pembuka (hook), analisis taktik, hingga segmen debat agar alur syuting lancar.',
        'Mengurangi waktu jeda saat rekaman karena narasumber memegang panduan alur yang jelas.',
      ],
      image_url: null,
      demo_url: null,
      sort_order: 9,
    },
  ],
  achievements: [
    {
      id: '33333333-3333-4333-8333-333333333301',
      title: 'Sertifikasi Kompetensi BNSP — 3D Animation',
      issuer: 'Badan Nasional Sertifikasi Profesi (via PT Jobhun Membangun Indonesia)',
      year: '2025',
      description: 'Sertifikasi kompetensi nasional pada bidang pemodelan dan animasi 3D.',
      source_url: null,
      status: 'published',
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      title: 'Juara 2 Lomba Ilustrasi Komik Strip',
      issuer: 'Kompetisi Ilustrasi Komik Strip Indie',
      year: 'November 2026',
      description: 'Meraih peringkat kedua dengan karya komik strip hitam-putih bergaya minimalis.',
      source_url: null,
      status: 'published',
    },
    {
      id: '33333333-3333-4333-8333-333333333303',
      title: 'Cisco Networking Academy Digital Credentials',
      issuer: 'Cisco Networking Academy',
      year: '2026',
      description: 'Menyelesaikan kurikulum dan kredensial digital pada bidang Jaringan Komputer.',
      source_url: null,
      status: 'published',
    },
  ],
  skills_grouped: [
    {
      id: '44444444-4444-4444-8444-444444444401',
      label: 'Konten & Video',
      items:
        'Content Strategy, Videografi, Video Editing (Adobe Premiere Pro, CapCut), Color Grading, After Movie, Caption Copywriting',
      sort_order: 1,
    },
    {
      id: '44444444-4444-4444-8444-444444444402',
      label: '3D & Desain Visual',
      items:
        '3D Modeling & Animation (Blender — Low-Poly & Film), Desain Grafis (Adobe Illustrator, Adobe Photoshop), Figma UI/UX, Ilustrasi Komik',
      sort_order: 2,
    },
    {
      id: '44444444-4444-4444-8444-444444444403',
      label: 'Teknologi & Web',
      items: 'HTML/CSS/JS, Game Web Interaktif, Analisis & Desain Sistem (DFD/UML), GitHub, Docker',
      sort_order: 3,
    },
    {
      id: '44444444-4444-4444-8444-444444444404',
      label: 'Soft Skills',
      items:
        'Kepemimpinan Tim Kreatif, Koordinasi Volunteer & Event, Riset Konten, Manajemen Deadline Publikasi, Komunikasi Kolaboratif',
      sort_order: 4,
    },
  ],
  social_links: [
    {
      id: '55555555-5555-4555-8555-555555555501',
      platform: 'Instagram',
      url: 'https://www.instagram.com/daigustiantoro_',
      sort_order: 1,
    },
    {
      id: '55555555-5555-4555-8555-555555555502',
      platform: 'GitHub',
      url: 'https://github.com/DaiGustiantoro',
      sort_order: 2,
    },
  ],
};
