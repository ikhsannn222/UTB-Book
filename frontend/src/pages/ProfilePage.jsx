import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookMarked,
  Download,
  LogOut,
  Save,
  ShieldCheck,
  QrCode,
} from 'lucide-react';
import api from '../services/api';
import { useAuthStore } from '../stores/useAuthStore';
import { formatRupiah } from '../utils/formatters';
import { swalConfirm, swalError, swalSuccess } from '../utils/swal';

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, summary, fetchMe, logout } = useAuthStore();
  const qrWrapperRef = useRef(null);

  const [name, setName] = useState(user?.name || '');
  const [whatsappNumber, setWhatsappNumber] = useState(user?.whatsappNumber || '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setWhatsappNumber(user.whatsappNumber || '');
    }
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/users/${user.id}`, {
        name: name.trim(),
        whatsappNumber: whatsappNumber.trim(),
        password: password || undefined,
      });
      await fetchMe();
      setPassword('');
      await swalSuccess('Profil Diperbarui', 'Perubahan data akun Anda berhasil disimpan.');
    } catch (err) {
      swalError('Gagal Memperbarui Profil', err.message);
    } finally {
      setSaving(false);
    }
  };

  // POIN 1: Unduh Kartu QR Anggota sebagai file PNG resolusi tinggi
  const handleDownloadQr = () => {
    try {
      const svgEl = qrWrapperRef.current?.querySelector('svg');
      if (!svgEl) return swalError('Gagal', 'Elemen QR Code tidak ditemukan.');

      const svgData = new XMLSerializer().serializeToString(svgEl);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 820;
        const ctx = canvas.getContext('2d');

        // Background kartu
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Header Deep Teal UTB-Book
        ctx.fillStyle = '#14534B';
        ctx.fillRect(0, 0, canvas.width, 148);

        ctx.fillStyle = '#F59E0B';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('KARTU ANGGOTA DIGITAL', canvas.width / 2, 54);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 34px Georgia, serif';
        ctx.fillText('UTB-Book Perpustakaan', canvas.width / 2, 98);

        ctx.fillStyle = '#CCFBF1';
        ctx.font = '16px sans-serif';
        ctx.fillText('Universitas Teknologi Bandung', canvas.width / 2, 128);

        // Gambar QR Code di tengah
        const qrSize = 400;
        ctx.drawImage(img, (canvas.width - qrSize) / 2, 188, qrSize, qrSize);

        // Identitas Mahasiswa
        ctx.fillStyle = '#1F2937';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(user.name, canvas.width / 2, 646);

        ctx.fillStyle = '#14534B';
        ctx.font = 'bold 26px monospace';
        ctx.fillText(`NIM: ${user.nim}`, canvas.width / 2, 690);

        ctx.fillStyle = '#6B7280';
        ctx.font = '16px sans-serif';
        ctx.fillText('Tunjukkan QR ini ke petugas di Meja Sirkulasi UTB', canvas.width / 2, 745);

        // Border halus
        ctx.strokeStyle = '#14534B';
        ctx.lineWidth = 6;
        ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `QR-Anggota-UTB-${user.nim}.png`;
        link.click();

        URL.revokeObjectURL(svgUrl);
        swalSuccess('QR Berhasil Diunduh', `File QR-Anggota-UTB-${user.nim}.png telah tersimpan.`);
      };
      img.src = svgUrl;
    } catch (err) {
      swalError('Gagal Mengunduh QR', err.message);
    }
  };

  const handleLogout = async () => {
    const yes = await swalConfirm({
      title: 'Keluar dari UTB-Book?',
      text: 'Sesi login Anda akan diakhiri.',
      confirmText: 'Ya, Logout',
    });
    if (yes) {
      await logout();
      navigate('/');
    }
  };

  if (!user) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-7">
      {/* Banner Peringatan Blokir / Denda */}
      {user.isBlocked && (
        <div className="flex items-start gap-3 rounded-3xl border border-red-200 bg-red-50 p-5 text-sm text-red-800 shadow-xs">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-[#D94E28]" />
          <div>
            <p className="font-bold">Akun Anda Sedang Terblokir Sementara</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              Anda memiliki tanggungan denda aktif sebesar{' '}
              <strong>{formatRupiah(summary?.unpaidFinesTotal || 0)}</strong> atau buku rusak/hilang.
              Silakan selesaikan administrasi di meja sirkulasi Perpustakaan UTB agar hak booking &
              peminjaman aktif kembali.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Digital Member QR Card (PDF hal. 11 & 27) */}
        <div className="lg:col-span-5 rounded-3xl bg-[#14534B] p-7 text-white shadow-editorial relative overflow-hidden">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-amber-400/15 blur-2xl" />
          <div className="relative z-10 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  Kartu Anggota Digital UTB-Book
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold">{user.name}</h2>
                <p className="font-mono text-xs text-teal-200">{user.nim}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  user.isBlocked ? 'bg-red-500 text-white' : 'bg-amber-400 text-[#0F3F39]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {user.isBlocked ? 'Terblokir' : 'Aktif'}
              </span>
            </div>

            {/* QR Code dari NIM Mahasiswa + Tombol Unduh PNG (Poin 1) */}
            <div
              ref={qrWrapperRef}
              className="flex flex-col items-center rounded-2xl bg-white p-5 text-[#1F2937] shadow-lg"
            >
              <QRCodeSVG value={user.nim} size={184} fgColor="#14534B" bgColor="#FFFFFF" />
              <div className="mt-3 flex items-center gap-1.5 font-mono text-sm font-extrabold text-[#14534B]">
                <QrCode className="h-4 w-4" />
                {user.nim}
              </div>
              <p className="mt-1 text-[11px] text-stone-500 text-center">
                Arahkan QR ini ke kamera petugas saat peminjaman di Meja Sirkulasi
              </p>
              <button
                type="button"
                onClick={handleDownloadQr}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#14534B] px-5 py-2 text-xs font-bold text-white hover:bg-[#0F3F39] transition shadow-xs"
              >
                <Download className="h-3.5 w-3.5" /> Unduh QR Anggota (PNG)
              </button>
            </div>

            {/* Quota Summary */}
            <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-white/10 p-4 text-center">
              <div>
                <p className="text-[11px] text-teal-200">Kuota Buku</p>
                <p className="mt-0.5 text-lg font-extrabold text-amber-300">
                  {summary?.quotaUsed ?? 0} / {summary?.quotaMax ?? 2}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-teal-200">Pinjaman</p>
                <p className="mt-0.5 text-lg font-bold">{summary?.activeLoansCount ?? 0}</p>
              </div>
              <div>
                <p className="text-[11px] text-teal-200">Batal Hari Ini</p>
                <p className="mt-0.5 text-lg font-bold">
                  {user.todayCancelCount ?? 0} / {summary?.maxDailyCancellations ?? 3}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Quick Links + Edit Profile Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/bookings"
              className="rounded-3xl border border-stone-200 bg-white p-5 shadow-soft hover:border-[#14534B] transition flex items-center gap-4"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <BookmarkCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs text-stone-500">Booking Aktif (24 Jam)</p>
                <p className="text-xl font-extrabold text-[#1F2937]">
                  {summary?.activeBookingsCount ?? 0} Tiket
                </p>
              </div>
            </Link>

            <Link
              to="/loans"
              className="rounded-3xl border border-stone-200 bg-white p-5 shadow-soft hover:border-[#14534B] transition flex items-center gap-4"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E7F2F0] text-[#14534B]">
                <BookMarked className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs text-stone-500">Sedang Dipinjam</p>
                <p className="text-xl font-extrabold text-[#1F2937]">
                  {summary?.activeLoansCount ?? 0} Buku
                </p>
              </div>
            </Link>
          </div>

          <form
            onSubmit={handleUpdateProfile}
            className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-soft space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-[#1F2937]">Pengaturan Profil</h3>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-3.5 py-1.5 text-xs font-bold text-[#D94E28] hover:bg-red-50 transition"
              >
                <LogOut className="h-3.5 w-3.5" /> Logout
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-500">NIM</label>
                <input
                  disabled
                  value={user.nim}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-100 px-4 py-2.5 text-sm font-mono text-stone-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-500">Email Kampus</label>
                <input
                  disabled
                  value={user.email}
                  className="w-full rounded-2xl border border-stone-200 bg-stone-100 px-4 py-2.5 text-sm text-stone-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">Nama Lengkap</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-2.5 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600">Nomor WhatsApp</label>
                <input
                  required
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-2.5 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-stone-600">
                  Kata Sandi Baru (Kosongkan jika tidak ingin mengubah)
                </label>
                <input
                  type="password"
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-2xl border border-stone-200 bg-[#FBF9F5] px-4 py-2.5 text-sm focus:border-[#14534B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-[#14534B] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0F3F39] disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </motion.div>
  );
}
