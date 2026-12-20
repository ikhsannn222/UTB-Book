import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Library, UserPlus } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { swalError, swalSuccess } from '../utils/swal';

/**
 * Halaman Registrasi Mandiri Mahasiswa
 * REVISI WAJIB #9: Wajib meminta Nomor WhatsApp aktif
 * QR Anggota dibuat otomatis setelah akun berhasil dibuat
 */
export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuthStore();
  const [form, setForm] = useState({
    nim: '',
    name: '',
    email: '',
    whatsappNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.whatsappNumber.trim()) {
      return swalError('Nomor WhatsApp Wajib Diisi', 'Masukkan nomor WhatsApp aktif untuk pengingat jatuh tempo.');
    }
    if (form.password.length < 6) {
      return swalError('Kata Sandi Terlalu Pendek', 'Kata sandi minimal 6 karakter.');
    }
    if (form.password !== form.confirmPassword) {
      return swalError('Konfirmasi Tidak Cocok', 'Kata sandi dan konfirmasi kata sandi harus sama.');
    }

    setSubmitting(true);
    try {
      const res = await register({
        nim: form.nim.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        whatsappNumber: form.whatsappNumber.trim(),
        password: form.password,
      });
      await swalSuccess(
        'Registrasi Berhasil!',
        res.message || 'QR Anggota digital Anda sudah dibuat otomatis.'
      );
      navigate('/profile');
    } catch (err) {
      swalError('Registrasi Gagal', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] flex flex-col justify-center px-5 py-10">
      <div className="mx-auto w-full max-w-lg">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#14534B] transition"
        >
          <ArrowLeft className="h-4 w-4" /> Kembali ke Beranda
        </button>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-stone-200 bg-white p-8 shadow-editorial"
        >
          <div className="flex items-center gap-2.5 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14534B] text-amber-300">
              <Library className="h-5 w-5" />
            </div>
            <div>
              <p className="font-serif text-xl font-bold text-[#14534B] leading-none">UTB-Book</p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                Registrasi Mandiri Mahasiswa
              </p>
            </div>
          </div>

          <h1 className="font-serif text-3xl font-bold text-[#1F2937]">Buat Akun Anggota</h1>
          <p className="mt-1 text-sm text-stone-500">
            QR Anggota digital akan langsung dibuat dari NIM Anda setelah registrasi selesai.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                  NIM Mahasiswa *
                </label>
                <input
                  required
                  value={form.nim}
                  onChange={(e) => setForm({ ...form, nim: e.target.value })}
                  placeholder="25552011200"
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm font-mono focus:border-[#14534B] focus:bg-white focus:outline-none"
                />
              </div>

              {/* REVISI WAJIB #9: Nomor WhatsApp Wajib */}
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                  Nomor WhatsApp Aktif *
                </label>
                <input
                  required
                  type="tel"
                  value={form.whatsappNumber}
                  onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                  placeholder="081234567890"
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                Nama Lengkap *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama sesuai Kartu Tanda Mahasiswa"
                className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                Email Kampus (@utb.ac.id) *
              </label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nim@utb.ac.id"
                className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                  Kata Sandi *
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-stone-600">
                  Konfirmasi Sandi *
                </label>
                <input
                  required
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Ulangi kata sandi"
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-3 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#14534B] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#0F3F39] disabled:opacity-50 transition"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Membuat Akun & QR Anggota...' : 'Daftar & Buat QR Anggota'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-stone-500">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-bold text-[#14534B] hover:underline">
              Masuk di sini
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
