import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Library, Lock, User } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import { swalError, swalSuccess } from '../utils/swal';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      return swalError('Data Belum Lengkap', 'Masukkan NIM atau Email serta kata sandi Anda.');
    }

    setSubmitting(true);
    try {
      const res = await login({ identifier, password });
      await swalSuccess('Login Berhasil', `Selamat datang, ${res.data?.user?.name}!`);
      navigate('/catalog');
    } catch (err) {
      swalError('Login Gagal', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] flex flex-col justify-center px-5 py-10">
      <div className="mx-auto w-full max-w-md">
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
          <div className="flex items-center gap-2.5 mb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14534B] text-amber-300">
              <Library className="h-5 w-5" />
            </div>
            <div>
              <p className="font-serif text-xl font-bold text-[#14534B] leading-none">UTB-Book</p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                Portal Mahasiswa UTB
              </p>
            </div>
          </div>

          <h1 className="font-serif text-3xl font-bold text-[#1F2937]">Masuk Akun</h1>
          <p className="mt-1 text-sm text-stone-500">
            Gunakan NIM dan kata sandi untuk mengakses katalog, booking 24 jam, dan QR Anggota.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-600">
                NIM atau Email Kampus
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Contoh: 25552011153"
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] py-3 pl-10 pr-4 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14534B]/15"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-600">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] py-3 pl-10 pr-4 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#14534B]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#14534B] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#0F3F39] disabled:opacity-50 transition"
            >
              {submitting ? 'Memverifikasi...' : 'Masuk Sekarang'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-stone-500">
            Akun mahasiswa sudah terdaftar menggunakan NIM &amp; email kampus UTB. Hubungi petugas
            perpustakaan jika mengalami kendala akses.
          </p>

          {/* Akun Demo Mahasiswa dari PDF hal. 20 */}
          <div className="mt-6 rounded-2xl border border-stone-200 bg-[#F7F5F0] p-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Akun Uji Coba Mahasiswa (Klik untuk Isi Otomatis):
            </p>
            <div className="space-y-1.5">
              {[
                { nim: '25552011153', name: 'Azahra Aida Putri RD', tag: 'Aktif / Normal' },
                { nim: '25552011149', name: 'Devina Kirania', tag: 'Terblokir (Denda Rp3.000)' },
                { nim: '25552011140', name: 'Intan Nurjamilah', tag: 'Kuota Penuh (2/2 Buku)' },
              ].map((demo) => (
                <button
                  key={demo.nim}
                  type="button"
                  onClick={() => {
                    setIdentifier(demo.nim);
                    setPassword('mhs123');
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white px-3 py-2 text-left text-xs hover:border-[#14534B] transition"
                >
                  <div>
                    <p className="font-bold text-[#1F2937]">{demo.name}</p>
                    <p className="font-mono text-[11px] text-stone-400">{demo.nim} / mhs123</p>
                  </div>
                  <span className="rounded-full bg-[#E7F2F0] px-2 py-0.5 text-[10px] font-semibold text-[#14534B]">
                    {demo.tag}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
