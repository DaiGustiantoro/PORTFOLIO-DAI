import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computePortfolioStats,
  countUniqueTools,
  extractYearSortKey,
  getPublishedAchievementsSorted,
  inferAchievementBadge,
  parseSkillItems,
  resolveMetricCardMeta,
} from './statsHelpers';
import type { AchievementRow, SkillGroupRow } from './types';

test('parseSkillItems splits comma, semicolon, and newline cleanly', () => {
  assert.deepEqual(
    parseSkillItems('Blender, Premiere Pro; CapCut\n  Figma , '),
    ['Blender', 'Premiere Pro', 'CapCut', 'Figma']
  );
  assert.deepEqual(
    parseSkillItems('Video Editing (Adobe Premiere Pro, CapCut), Color Grading'),
    ['Video Editing (Adobe Premiere Pro, CapCut)', 'Color Grading']
  );
  assert.deepEqual(parseSkillItems(''), []);
  assert.deepEqual(parseSkillItems(null), []);
});

test('countUniqueTools deduplicates case-insensitively across groups', () => {
  const groups: SkillGroupRow[] = [
    { id: '1', label: 'Video', items: 'Premiere Pro, CapCut, Blender', sort_order: 1 },
    { id: '2', label: '3D', items: 'blender, Figma, Docker', sort_order: 2 },
  ];
  assert.equal(countUniqueTools(groups), 5);
});

test('extractYearSortKey picks the latest 4-digit year', () => {
  assert.equal(extractYearSortKey('November 2026'), 2026);
  assert.equal(extractYearSortKey('2024–2025'), 2025);
  assert.equal(extractYearSortKey('tanpa tahun'), 0);
});

test('getPublishedAchievementsSorted excludes drafts and sorts newest first', () => {
  const items: AchievementRow[] = [
    { id: 'a1', title: 'Sertifikasi Lama', issuer: 'X', year: '2023', description: '', source_url: null, status: 'published' },
    { id: 'a2', title: 'Draft Baru', issuer: 'Y', year: '2027', description: '', source_url: null, status: 'draft' },
    { id: 'a3', title: 'Juara Baru', issuer: 'Z', year: 'November 2026', description: '', source_url: null, status: 'published' },
    { id: 'a4', title: 'Cisco 2025', issuer: 'Cisco', year: '2025', description: '', source_url: null, status: 'published' },
  ];
  const sorted = getPublishedAchievementsSorted(items);
  assert.deepEqual(
    sorted.map((i) => i.id),
    ['a3', 'a4', 'a1']
  );
});

test('inferAchievementBadge classifies known keywords', () => {
  assert.equal(inferAchievementBadge('Sertifikasi BNSP 3D Animation'), 'Sertifikasi Nasional');
  assert.equal(inferAchievementBadge('Juara 2 Lomba Komik Strip'), 'Penghargaan Kompetisi');
  assert.equal(inferAchievementBadge('Cisco Networking Digital Credential'), 'Kredensial Digital IT');
  assert.equal(inferAchievementBadge('Best Market Validation'), 'Pencapaian');
});

test('resolveMetricCardMeta links old static site_content cards to dynamic counts and routes', () => {
  const counts = { projects: 10, achievements: 8, experiences: 4, tools: 17 };

  const projects = resolveMetricCardMeta(
    { id: 'projects', value_source: 'projects_count', static_value: 9, suffix: '+', title: 'Proyek & Karya Utama', desc: '', spot: '' },
    counts
  );
  assert.equal(projects.route, '/proyek');
  assert.equal(projects.value, 10);
  assert.equal(projects.suffix, '');

  const achievements = resolveMetricCardMeta(
    { id: 'achievements', value_source: 'achievements_count', static_value: 3, suffix: '+', title: 'Sertifikasi & Prestasi', desc: '', spot: '' },
    counts
  );
  assert.equal(achievements.route, '/sertifikasi');
  assert.equal(achievements.value, 8);

  const exp = resolveMetricCardMeta(
    { id: 'coordinator', value_source: 'static', static_value: 2, suffix: '', title: 'Peran Koordinator Aktif', desc: '', spot: '' },
    counts
  );
  assert.equal(exp.route, '/pengalaman');
  assert.equal(exp.value, 4);
  assert.equal(exp.title, 'Pengalaman & Peran');

  const tools = resolveMetricCardMeta(
    { id: 'tools', value_source: 'static', static_value: 10, suffix: '+', title: 'Tools Kreatif & Dev', desc: '', spot: '' },
    counts
  );
  assert.equal(tools.route, '/tools');
  assert.equal(tools.value, 17);
});

test('computePortfolioStats ignores draft achievements', () => {
  const stats = computePortfolioStats({
    profile: {
      id: 1, full_name: '', nickname: '', headline: '', nim: '', major: '',
      class_semester: '', university: '', location: '', email: '', whatsapp: '',
      photo_url: null, summary: '',
      cv_settings: {
        full_name: '', headline: '', summary: '', email: '', phone: '', location: '',
        portfolio_link: '', font_family: 'serif', font_size: '10.5pt', language: 'id',
        show_academic_meta: true, show_photo: false,
        sections: { summary: true, education: true, experience: true, projects: true, skills: true, achievements: true },
        selected_project_ids: null, selected_achievement_ids: null,
      },
    },
    projects: [{ id: 'p1', title: '', category: '', year: '', role: '', tools: '', client: '', summary: '', highlights: [], image_url: null, demo_url: null, sort_order: 1 }],
    experiences: [{ id: 'e1', role: '', organization: '', period: '', location: '', bullets: [], sort_order: 1 }],
    education: [],
    achievements: [
      { id: 'a1', title: '', issuer: '', year: '2026', description: '', source_url: null, status: 'published' },
      { id: 'a2', title: '', issuer: '', year: '2026', description: '', source_url: null, status: 'draft' },
    ],
    skills_grouped: [{ id: 's1', label: 'A', items: 'React, Vite, react', sort_order: 1 }],
    social_links: [],
  });
  assert.deepEqual(stats, { projects: 1, achievements: 1, experiences: 1, tools: 2 });
});
