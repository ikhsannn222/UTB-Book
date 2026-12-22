'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Library, Lock, UserCheck, ArrowRight } from 'lucide-react';
import { apiFetch } from '@/components/AdminContext';
import { showError, showSuccess } from '@/components/SwalHelper';

export default function AdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      return showError('Form Belum Lengkap', 'Masukkan ID/Email dan kata sandi Anda.');
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });

      const role = res.data?.user?.role;
      if (!['admin', 'petugas'].includes(role)) {
        await apiFetch('/api/auth/logout', { method: 'POST' });
        return showError(
          'Akses Ditolak',
          'Halaman ini khusus Admin & Petugas Perpustakaan. Mahasiswa silakan login melalui Portal Mahasiswa (localhost:5173).'
        );
      }

      await showSuccess('Login Berhasil', `Selamat datang, ${res.data.user.name}!`);
      router.replace('/admin');
    } catch (err) {
      showError('Login Gagal', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F7F5F0]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#14534B] p-12 text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="absolute -left-24 -bottom-24 h-80 w-80 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-[#0F3F39] shadow-lg">
            <Library className="h-6 w-6" />
          </div>
          <div>
            <p className="font-serif text-2xl font-bold">UTB-Book</p>
            <p className="text-xs uppercase tracking-widest text-teal-200">
              Universitas Teknologi Bandung
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <span className="inline-block rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
            Dashboard Administrasi & Meja Sirkulasi
          </span>
          <h1 className="font-serif text-4xl font-bold leading-tight">
            Kelola Koleksi, Sirkulasi QR, dan Layanan Perpustakaan dengan Presisi.
          </h1>
          <p className="text-sm leading-relaxed text-teal-100/80">
            Terintegrasi dengan Google Books API v1, pelacakan eksemplar berbasis QR Code,
            moderasi ulasan otomatis, dan kalkulasi denda harian terstruktur.
          </p>
        </div>

        <p className="relative z-10 text-xs text-teal-200/70">
          © 2026 Perpustakaan Universitas Teknologi Bandung
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-8 shadow-xl">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-widest text-[#14534B]">
              Portal Staff Perpustakaan
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-[#1F2937]">Masuk Dashboard</h2>
            <p className="mt-1 text-sm text-stone-500">
              Gunakan akun Admin atau Petugas Perpustakaan UTB Anda.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                ID Petugas / Email Kampus
              </label>
              <div className="relative">
                <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ADM-001 atau azizah.perpus@utb.ac.id"
                  className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-3 pl-10 pr-4 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14534B]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-stone-200 bg-[#FBF9F5] py-3 pl-10 pr-4 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14534B]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14534B] py-3 text-sm font-semibold text-white shadow-md hover:bg-[#0F3F39] disabled:opacity-50 transition"
            >
              {submitting ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="mt-6 rounded-2xl border border-stone-200/80 bg-[#F7F5F0] p-4">
            <p className="text-xs font-bold text-stone-600 mb-2">Akun Demo Pengujian:</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIdentifier('ADM-001');
                  setPassword('admin123');
                }}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-left hover:border-[#14534B] transition"
              >
                <p className="text-xs font-bold text-[#14534B]">Admin</p>
                <p className="text-[11px] text-stone-500">ADM-001 / admin123</p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIdentifier('PTG-001');
                  setPassword('admin123');
                }}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-left hover:border-[#14534B] transition"
              >
                <p className="text-xs font-bold text-[#14534B]">Petugas</p>
                <p className="text-[11px] text-stone-500">PTG-001 / admin123</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
