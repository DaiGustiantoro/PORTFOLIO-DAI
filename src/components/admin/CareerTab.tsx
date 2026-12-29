import React, { useState } from 'react';
import { Pencil, Plus, Save, X } from 'lucide-react';
import {
  deleteEducation,
  deleteExperience,
  deleteSkillGroup,
  upsertEducation,
  upsertExperience,
  upsertSkillGroup,
} from '../../lib/portfolioService';
import type { EducationRow, ExperienceRow, SkillGroupRow } from '../../lib/types';
import {
  arrayToLines,
  btnDark,
  btnPrimary,
  btnSoft,
  ConfirmDeleteButton,
  Field,
  inputClass,
  linesToArray,
} from './AdminUi';

interface CareerTabProps {
  experiences: ExperienceRow[];
  education: EducationRow[];
  skills: SkillGroupRow[];
  onExperiencesChanged: (next: ExperienceRow[]) => void;
  onEducationChanged: (next: EducationRow[]) => void;
  onSkillsChanged: (next: SkillGroupRow[]) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function CareerTab({
  experiences,
  education,
  skills,
  onExperiencesChanged,
  onEducationChanged,
  onSkillsChanged,
  notify,
}: CareerTabProps) {
  const [busy, setBusy] = useState(false);

  // Experience state
  const [editExp, setEditExp] = useState<ExperienceRow | null>(null);
  const [expBullets, setExpBullets] = useState('');

  // Education state
  const [editEdu, setEditEdu] = useState<EducationRow | null>(null);
  const [eduDetails, setEduDetails] = useState('');

  // Skill state
  const [editSkill, setEditSkill] = useState<SkillGroupRow | null>(null);

  async function saveExp(e: React.FormEvent) {
    e.preventDefault();
    if (!editExp) return;
    setBusy(true);
    try {
      const saved = await upsertExperience({
        ...editExp,
        bullets: linesToArray(expBullets),
      });
      const exists = experiences.some((x) => x.id === saved.id);
      const next = (
        exists
          ? experiences.map((x) => (x.id === saved.id ? saved : x))
          : [...experiences, saved]
      ).sort((a, b) => a.sort_order - b.sort_order);
      onExperiencesChanged(next);
      setEditExp(null);
      notify('success', 'Pengalaman berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan pengalaman.');
    } finally {
      setBusy(false);
    }
  }

  async function removeExp(id: string) {
    setBusy(true);
    try {
      await deleteExperience(id);
      onExperiencesChanged(experiences.filter((x) => x.id !== id));
      notify('success', 'Pengalaman dihapus.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus pengalaman.');
    } finally {
      setBusy(false);
    }
  }

  async function saveEdu(e: React.FormEvent) {
    e.preventDefault();
    if (!editEdu) return;
    setBusy(true);
    try {
      const saved = await upsertEducation({
        ...editEdu,
        details: linesToArray(eduDetails),
      });
      const exists = education.some((x) => x.id === saved.id);
      const next = (
        exists ? education.map((x) => (x.id === saved.id ? saved : x)) : [...education, saved]
      ).sort((a, b) => a.sort_order - b.sort_order);
      onEducationChanged(next);
      setEditEdu(null);
      notify('success', 'Pendidikan berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan pendidikan.');
    } finally {
      setBusy(false);
    }
  }

  async function removeEdu(id: string) {
    setBusy(true);
    try {
      await deleteEducation(id);
      onEducationChanged(education.filter((x) => x.id !== id));
      notify('success', 'Pendidikan dihapus.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus pendidikan.');
    } finally {
      setBusy(false);
    }
  }

  async function saveSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!editSkill) return;
    setBusy(true);
    try {
      const saved = await upsertSkillGroup(editSkill);
      const exists = skills.some((x) => x.id === saved.id);
      const next = (
        exists ? skills.map((x) => (x.id === saved.id ? saved : x)) : [...skills, saved]
      ).sort((a, b) => a.sort_order - b.sort_order);
      onSkillsChanged(next);
      setEditSkill(null);
      notify('success', 'Kelompok keahlian berhasil disimpan.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menyimpan keahlian.');
    } finally {
      setBusy(false);
    }
  }

  async function removeSkill(id: string) {
    setBusy(true);
    try {
      await deleteSkillGroup(id);
      onSkillsChanged(skills.filter((x) => x.id !== id));
      notify('success', 'Kelompok keahlian dihapus.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal menghapus keahlian.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* EXPERIENCES */}
      <section className="rounded-3xl border border-[#101114]/10 bg-white p-6 md:p-7 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">Pengalaman Organisasi &amp; Proyek</h2>
            <p className="text-xs text-[#101114]/55">Tabel <code className="font-mono">experiences</code> (poin bullets disimpan sebagai JSON array).</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditExp({
                id: '',
                role: '',
                organization: '',
                period: '',
                location: 'Purwokerto',
                bullets: [],
                sort_order: experiences.length + 1,
              });
              setExpBullets('');
            }}
            className={btnDark}
          >
            <Plus className="h-4 w-4" />
            Tambah Pengalaman
          </button>
        </div>

        {editExp ? (
          <form onSubmit={saveExp} className="rounded-2xl border border-[#0061ff]/25 bg-[#fbfbfc] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <b className="text-sm">{editExp.id ? 'Edit Pengalaman' : 'Pengalaman Baru'}</b>
              <button type="button" onClick={() => setEditExp(null)} className="p-1.5 rounded-full hover:bg-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Peran / Jabatan">
                <input className={inputClass} required value={editExp.role} onChange={(e) => setEditExp({ ...editExp, role: e.target.value })} />
              </Field>
              <Field label="Organisasi / Instansi">
                <input className={inputClass} required value={editExp.organization} onChange={(e) => setEditExp({ ...editExp, organization: e.target.value })} />
              </Field>
              <Field label="Periode">
                <input className={inputClass} value={editExp.period} onChange={(e) => setEditExp({ ...editExp, period: e.target.value })} placeholder="2025 – 2026" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Lokasi">
                  <input className={inputClass} value={editExp.location} onChange={(e) => setEditExp({ ...editExp, location: e.target.value })} />
                </Field>
                <Field label="Urutan">
                  <input type="number" className={inputClass} value={editExp.sort_order} onChange={(e) => setEditExp({ ...editExp, sort_order: parseInt(e.target.value, 10) || 1 })} />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Poin Kontribusi / Bullets (1 poin per baris)">
                  <textarea rows={4} className={inputClass} value={expBullets} onChange={(e) => setExpBullets(e.target.value)} />
                </Field>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditExp(null)} className={btnSoft}>Batal</button>
              <button type="submit" disabled={busy} className={btnPrimary}><Save className="h-4 w-4" /> Simpan</button>
            </div>
          </form>
        ) : null}

        <div className="space-y-3">
          {experiences.length === 0 ? (
            <p className="text-sm text-[#101114]/50">Belum ada data pengalaman di Supabase.</p>
          ) : (
            experiences.map((ex) => (
              <div key={ex.id} className="rounded-2xl border border-[#101114]/10 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-bold text-sm">{ex.role} — <span className="text-[#0061ff]">{ex.organization}</span></div>
                  <div className="text-xs text-[#101114]/55 mt-0.5">{ex.period} · {ex.location} · Urutan #{ex.sort_order}</div>
                  {ex.bullets.length > 0 ? (
                    <ul className="mt-2 list-disc list-inside text-xs text-[#101114]/75 space-y-0.5">
                      {ex.bullets.map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditExp({ ...ex });
                      setExpBullets(arrayToLines(ex.bullets));
                    }}
                    className={btnSoft}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <ConfirmDeleteButton disabled={busy} onConfirm={() => removeExp(ex.id)} />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* EDUCATION */}
      <section className="rounded-3xl border border-[#101114]/10 bg-white p-6 md:p-7 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">Pendidikan</h2>
            <p className="text-xs text-[#101114]/55">Tabel <code className="font-mono">education</code> (poin details disimpan sebagai JSON array).</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditEdu({
                id: '',
                institution: '',
                degree: '',
                period: '',
                location: 'Purwokerto, Jawa Tengah',
                details: [],
                sort_order: education.length + 1,
              });
              setEduDetails('');
            }}
            className={btnDark}
          >
            <Plus className="h-4 w-4" />
            Tambah Pendidikan
          </button>
        </div>

        {editEdu ? (
          <form onSubmit={saveEdu} className="rounded-2xl border border-[#0061ff]/25 bg-[#fbfbfc] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <b className="text-sm">{editEdu.id ? 'Edit Pendidikan' : 'Pendidikan Baru'}</b>
              <button type="button" onClick={() => setEditEdu(null)} className="p-1.5 rounded-full hover:bg-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Institusi / Kampus">
                <input className={inputClass} required value={editEdu.institution} onChange={(e) => setEditEdu({ ...editEdu, institution: e.target.value })} />
              </Field>
              <Field label="Gelar / Program Studi">
                <input className={inputClass} required value={editEdu.degree} onChange={(e) => setEditEdu({ ...editEdu, degree: e.target.value })} />
              </Field>
              <Field label="Periode">
                <input className={inputClass} value={editEdu.period} onChange={(e) => setEditEdu({ ...editEdu, period: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Lokasi">
                  <input className={inputClass} value={editEdu.location} onChange={(e) => setEditEdu({ ...editEdu, location: e.target.value })} />
                </Field>
                <Field label="Urutan">
                  <input type="number" className={inputClass} value={editEdu.sort_order} onChange={(e) => setEditEdu({ ...editEdu, sort_order: parseInt(e.target.value, 10) || 1 })} />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Detail Studi (1 poin per baris)">
                  <textarea rows={3} className={inputClass} value={eduDetails} onChange={(e) => setEduDetails(e.target.value)} />
                </Field>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditEdu(null)} className={btnSoft}>Batal</button>
              <button type="submit" disabled={busy} className={btnPrimary}><Save className="h-4 w-4" /> Simpan</button>
            </div>
          </form>
        ) : null}

        <div className="space-y-3">
          {education.length === 0 ? (
            <p className="text-sm text-[#101114]/50">Belum ada data pendidikan di Supabase.</p>
          ) : (
            education.map((ed) => (
              <div key={ed.id} className="rounded-2xl border border-[#101114]/10 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-bold text-sm">{ed.institution}</div>
                  <div className="text-xs text-[#0061ff] font-semibold mt-0.5">{ed.degree}</div>
                  <div className="text-xs text-[#101114]/55 mt-0.5">{ed.period} · {ed.location}</div>
                  {ed.details.length > 0 ? (
                    <ul className="mt-2 list-disc list-inside text-xs text-[#101114]/75 space-y-0.5">
                      {ed.details.map((d, i) => <li key={i}>{d}</li>)}
                    </ul>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditEdu({ ...ed });
                      setEduDetails(arrayToLines(ed.details));
                    }}
                    className={btnSoft}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <ConfirmDeleteButton disabled={busy} onConfirm={() => removeEdu(ed.id)} />
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* SKILLS GROUPED */}
      <section className="rounded-3xl border border-[#101114]/10 bg-white p-6 md:p-7 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">Keahlian Terkelompok (CV Formal)</h2>
            <p className="text-xs text-[#101114]/55">Tabel <code className="font-mono">skills_grouped</code> yang langsung mengisi tabel keahlian di CV Formal A4.</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditSkill({ id: '', label: '', items: '', sort_order: skills.length + 1 })
            }
            className={btnDark}
          >
            <Plus className="h-4 w-4" />
            Tambah Kelompok
          </button>
        </div>

        {editSkill ? (
          <form onSubmit={saveSkill} className="rounded-2xl border border-[#0061ff]/25 bg-[#fbfbfc] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <b className="text-sm">{editSkill.id ? 'Edit Keahlian' : 'Kelompok Keahlian Baru'}</b>
              <button type="button" onClick={() => setEditSkill(null)} className="p-1.5 rounded-full hover:bg-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-3">
                <Field label="Nama Kelompok (Label)">
                  <input className={inputClass} required value={editSkill.label} onChange={(e) => setEditSkill({ ...editSkill, label: e.target.value })} placeholder="Konten & Video" />
                </Field>
              </div>
              <Field label="Urutan">
                <input type="number" className={inputClass} value={editSkill.sort_order} onChange={(e) => setEditSkill({ ...editSkill, sort_order: parseInt(e.target.value, 10) || 1 })} />
              </Field>
              <div className="md:col-span-4">
                <Field label="Daftar Keahlian / Tools (pisahkan dengan koma)">
                  <textarea rows={2} className={inputClass} required value={editSkill.items} onChange={(e) => setEditSkill({ ...editSkill, items: e.target.value })} />
                </Field>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditSkill(null)} className={btnSoft}>Batal</button>
              <button type="submit" disabled={busy} className={btnPrimary}><Save className="h-4 w-4" /> Simpan</button>
            </div>
          </form>
        ) : null}

        <div className="space-y-2.5">
          {skills.length === 0 ? (
            <p className="text-sm text-[#101114]/50">Belum ada data keahlian di Supabase.</p>
          ) : (
            skills.map((sk) => (
              <div key={sk.id} className="rounded-2xl border border-[#101114]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-sm">{sk.label} <span className="text-xs font-medium text-[#101114]/45">#{sk.sort_order}</span></div>
                  <div className="text-xs text-[#101114]/70 mt-0.5">{sk.items}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => setEditSkill({ ...sk })} className={btnSoft}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <ConfirmDeleteButton disabled={busy} onConfirm={() => removeSkill(sk.id)} />
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
