import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, LogIn, Mail } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { navigateTo } from '../lib/router';
import { btnDark, inputClass, labelClass } from '../components/admin/AdminUi';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        navigateTo('/admin');
      } else {
        setChecking(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Email dan password wajib diisi.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) {
        setErrorMsg(
          error.message === 'Invalid login credentials'
            ? 'Email atau password tidak sesuai.'
            : error.message
        );
        return;
      }
      if (data.session) {
        navigateTo('/admin');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi server autentikasi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-[#fbfbfc] text-[#101114] flex items-center justify-center p-5"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={() => navigateTo('/')}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#101114]/10 bg-white px-4 py-2 text-sm font-semibold text-[#101114] shadow-xs transition hover:bg-[#f3f3f5] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Portofolio
        </button>

        <div className="rounded-3xl border border-[#101114]/10 bg-white p-8 shadow-[0_20px_50px_rgba(16,17,20,0.06)]">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#101114] text-lg font-extrabold text-white">
              D<span className="text-[#c6f135]">.</span>
            </span>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Panel Admin Portofolio</h1>
              <p className="text-xs font-medium text-[#101114]/55">
                Masuk dengan akun Supabase Auth terdaftar
              </p>
            </div>
          </div>

          {checking ? (
            <div className="py-10 text-center text-sm font-medium text-[#101114]/60">
              Memeriksa sesi login...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg ? (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#c62828]/20 bg-[#fff1f0] px-4 py-3 text-sm font-semibold text-[#b71c1c]"
                >
                  {errorMsg}
                </div>
              ) : null}

              <div>
                <label htmlFor="admin-email" className={labelClass}>
                  Email Admin
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#101114]/40" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className={labelClass}>
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#101114]/40" />
                  <input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`${btnDark} w-full py-3 mt-2`}
              >
                <LogIn className="h-4 w-4" />
                {loading ? 'Memproses...' : 'Masuk ke Dashboard'}
              </button>
            </form>
          )}

          <p className="mt-6 border-t border-[#101114]/8 pt-4 text-center text-xs text-[#101114]/45">
            Akses khusus pemilik portofolio. Tidak tersedia pendaftaran akun publik.
          </p>
        </div>
      </div>
    </div>
  );
}
